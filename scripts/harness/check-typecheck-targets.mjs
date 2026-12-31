#!/usr/bin/env node
// Sensor computacional: todo projeto do Nx tem um alvo `typecheck` que roda o TypeScript de verdade
// e cobre todos os tsconfig do projeto (ADR-0034).
// Uso: node scripts/harness/check-typecheck-targets.mjs
//
// Por que existe: o plugin @nx/js/typescript troca o comando do `typecheck` por um `echo` quando algum
// tsconfig referenciado tem `noEmit: true`, e não cria o alvo em projetos Next.js. Nos dois casos o
// `nx affected -t typecheck` fica verde sem checar nada (ver docs/harness/aprendizados.md).
//
// Regras, para cada projeto:
//   - existe o alvo `typecheck`;
//   - todos os comandos dele começam com `tsc` (nunca `echo`);
//   - todo tsconfig da raiz do projeto é checado: pelo `tsc --build` (referenciado no tsconfig.json)
//     ou por um `-p <arquivo>` explícito.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { printReport } from './report.mjs';

function error(rule, file, what, why, fix) {
  return { rule, file, what, why, fix };
}

function commandsOf(target) {
  const options = target.options ?? {};
  if (typeof options.command === 'string') return [options.command];
  if (Array.isArray(options.commands)) return options.commands.map((c) => (typeof c === 'string' ? c : c.command));
  if (typeof target.command === 'string') return [target.command];
  return [];
}

// tsconfig.json com comentários e vírgulas sobrando não é JSON puro; aqui só precisamos dos "path".
function referencedConfigs(projectDir) {
  const file = join(projectDir, 'tsconfig.json');
  if (!existsSync(file)) return [];
  const text = readFileSync(file, 'utf8');
  return [...text.matchAll(/"path"\s*:\s*"\.\/([^"]+)"/g)].map((m) => (m[1].endsWith('.json') ? m[1] : `${m[1]}/tsconfig.json`));
}

export function checkTypecheckTargets(root, projects) {
  const errors = [];
  const rows = [];
  for (const { name, root: projectRoot, targets } of projects) {
    const where = `${projectRoot}/package.json`;
    const target = targets.typecheck;
    if (!target) {
      errors.push(error('typecheck-ausente', where, `o projeto ${name} não tem alvo typecheck`,
        'sem o alvo, o harness e o CI não checam os tipos do projeto (o @nx/js não cria o alvo em projetos Next.js)',
        'declare um alvo typecheck explícito com `tsc --noEmit -p <tsconfig>` para cada tsconfig, como em apps/web/package.json'));
      rows.push({ ok: false, label: name, detail: 'sem alvo typecheck' });
      continue;
    }
    const commands = commandsOf(target);
    const fake = commands.filter((c) => !/^tsc\s/.test(c.trim()));
    if (!commands.length || fake.length) {
      errors.push(error('typecheck-desligado', where, `o typecheck de ${name} não roda o tsc: ${fake.join(' && ') || '(sem comando)'}`,
        'o @nx/js troca o comando por um echo quando um tsconfig referenciado tem "noEmit: true"; o alvo fica verde sem checar nada',
        'tire o "noEmit: true" do tsconfig referenciado (dê um "outDir" em out-tsc, como em libs/ui-mobile/tsconfig.spec.json)'));
      rows.push({ ok: false, label: name, detail: fake[0] ?? 'sem comando' });
      continue;
    }
    const projectDir = join(root, projectRoot);
    const build = commands.some((c) => /\s--build\b/.test(c));
    // No `tsc --build`, o tsconfig.json é a solução que junta os outros; sem ele, também precisa de `-p`.
    const configs = readdirSync(projectDir).filter((f) => (build ? /^tsconfig\..+\.json$/ : /^tsconfig(\..+)?\.json$/).test(f));
    const covered = new Set(build ? referencedConfigs(projectDir) : commands.flatMap((c) => [...c.matchAll(/-p\s+(\S+)/g)].map((m) => m[1].replace(/^\.\//, ''))));
    const missing = configs.filter((c) => !covered.has(c));
    if (missing.length) {
      errors.push(error('tsconfig-sem-typecheck', where, `o typecheck de ${name} não checa ${missing.join(', ')}`,
        'arquivos incluídos só nesses tsconfig (testes, por exemplo) ficariam sem checagem de tipos',
        build ? 'referencie o arquivo no tsconfig.json do projeto' : 'acrescente `tsc --noEmit -p <arquivo>` aos comandos do alvo'));
    }
    rows.push({ ok: missing.length === 0, label: name, detail: `${build ? 'tsc --build' : 'tsc -p'}: ${configs.join(', ') || 'tsconfig.json'}` });
  }
  return { errors, rows };
}

export function formatErrors(errors) {
  return errors
    .map((e) => `✗ [${e.rule}] ${e.file}\n  O quê: ${e.what}\n  Por quê: ${e.why}\n  Como corrigir: ${e.fix}`)
    .join('\n\n');
}

async function readProjects() {
  process.env.NX_DAEMON ??= 'false';
  const { createProjectGraphAsync } = await import('nx/src/devkit-exports.js');
  const graph = await createProjectGraphAsync({ exitOnError: false });
  return Object.values(graph.nodes).map((n) => ({ name: n.name, root: n.data.root, targets: n.data.targets ?? {} }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const { errors, rows } = checkTypecheckTargets(root, await readProjects());
  printReport('check-typecheck-targets: typecheck de verdade em todo projeto',
    '✓ o alvo typecheck roda o tsc em todos os tsconfig do projeto · ✗ alvo ausente, desligado (echo) ou com tsconfig de fora (ADR-0034).',
    [{ title: `Projetos do Nx (${rows.length})`, rows }]);
  if (errors.length) {
    process.stderr.write(`${formatErrors(errors)}\n\ncheck-typecheck-targets: ${errors.length} problema(s).\n`);
    process.exit(1);
  }
  process.stdout.write('check-typecheck-targets: ok\n');
}
