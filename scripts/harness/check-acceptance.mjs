#!/usr/bin/env node
// Sensor computacional: liga cada critério de aceitação das specs a um teste (ADR-0023).
// Uso: node scripts/harness/check-acceptance.mjs
//
// Regras:
//   - todo critério na seção "Critérios de aceitação" começa com um id CA-NNN-XX, com NNN = número da spec,
//     e os ids são únicos e sequenciais (01, 02, ...);
//   - um critério marcado [x] precisa de pelo menos um teste que cite o id;
//   - uma spec com status "Concluída" não pode ter critério sem [x];
//   - um teste não pode citar um id que não existe em nenhuma spec.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { printReport } from './report.mjs';

const TEST_FILE = /\.(test|spec)\.(ts|tsx|js|jsx|mts|cts|mjs)$/;
const SKIP_DIRS = new Set(['node_modules', 'dist', '.next', '.expo', '.nx', 'out-tsc', 'test-output', '.git']);
const SPEC_FILE = /^(\d{3})-.+\.md$/;
const CRITERION = /^- \[( |x)\] (?:\*\*(CA-\d{3}-\d{2})\*\* )?(.*)$/;

function error(rule, file, what, why, fix) {
  return { rule, file, what, why, fix };
}

function walkTests(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkTests(full, out);
    else if (TEST_FILE.test(name)) out.push(full);
  }
  return out;
}

function readSpecs(root) {
  const dir = join(root, 'docs', 'features');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => SPEC_FILE.test(name))
    .map((name) => {
      const file = join(dir, name);
      const text = readFileSync(file, 'utf8');
      const number = name.slice(0, 3);
      const status = text.match(/^- \*\*Status:\*\* (\S+)/m)?.[1] ?? '';
      const criteria = [];
      let inSection = false;
      text.split('\n').forEach((line, i) => {
        if (/^## /.test(line)) inSection = /^## Critérios de aceitação/.test(line);
        if (!inSection) return;
        const m = line.match(CRITERION);
        if (m) criteria.push({ done: m[1] === 'x', id: m[2], line: i + 1, text: m[3] });
      });
      const title = text.match(/^# Feature \d{3}: (.+)$/m)?.[1] ?? name;
      return { file: relative(root, file).replaceAll('\\', '/'), number, title, status, criteria };
    });
}

function citedIds(root) {
  const tests = [...walkTests(join(root, 'libs')), ...walkTests(join(root, 'apps'))];
  const cited = new Map(); // id -> arquivos de teste
  for (const file of tests) {
    for (const m of readFileSync(file, 'utf8').matchAll(/\bCA-\d{3}-\d{2}\b/g)) {
      const list = cited.get(m[0]) ?? [];
      const rel = relative(root, file).replaceAll('\\', '/');
      if (!list.includes(rel)) list.push(rel);
      cited.set(m[0], list);
    }
  }
  return { tests: tests.length, cited };
}

export function checkAcceptance(root) {
  const errors = [];
  const specs = readSpecs(root);
  const { cited } = citedIds(root);

  const known = new Set();
  for (const spec of specs) {
    spec.criteria.forEach((c, index) => {
      const where = `${spec.file}:${c.line}`;
      const expected = `CA-${spec.number}-${String(index + 1).padStart(2, '0')}`;
      if (c.id !== expected) {
        errors.push(error(
          'criterio-sem-id', where,
          c.id ? `O critério tem o id ${c.id}, mas o esperado nesta posição é ${expected}.` : `O critério não tem id; o esperado é ${expected}.`,
          'O id liga o critério ao teste que o prova; ids fora de ordem ou repetidos quebram esse rastreio (ADR-0023).',
          `Comece a linha com "- [ ] **${expected}** **Dado** …". Se renumerou critérios, atualize os testes que citam os ids antigos.`,
        ));
        return;
      }
      known.add(c.id);
      if (c.done && !cited.has(c.id)) {
        errors.push(error(
          'criterio-sem-teste', where,
          `${c.id} está marcado [x], mas nenhum teste em libs/ ou apps/ cita esse id.`,
          'Um critério só está feito quando um teste prova o comportamento (ADR-0023).',
          `Escreva o teste com o id no nome, ex.: it('${c.id}: …'), ou desmarque o critério ([ ]) até o teste existir.`,
        ));
      }
      if (!c.done && spec.status === 'Concluída') {
        errors.push(error(
          'spec-concluida-incompleta', where,
          `A spec está "Concluída", mas ${c.id} não está marcado [x].`,
          'Concluída significa que todos os critérios têm teste (ADR-0023).',
          'Implemente e teste o critério e marque [x], ou volte o status da spec para "Em andamento".',
        ));
      }
    });
  }

  for (const [id, files] of cited) {
    if (!known.has(id)) {
      errors.push(error(
        'teste-cita-criterio-inexistente', files[0],
        `O teste cita ${id}, que não existe em nenhuma spec de docs/features.`,
        'Um id que não existe não prova nada e esconde um critério renumerado ou apagado (ADR-0023).',
        'Corrija o id no nome do teste para o critério certo da spec.',
      ));
    }
  }
  return errors;
}

export function formatErrors(errors) {
  return errors
    .map((e) => `✗ [${e.rule}] ${e.file}\n  O QUE: ${e.what}\n  POR QUÊ: ${e.why}\n  COMO CORRIGIR: ${e.fix}`)
    .join('\n\n');
}

// Relatório critério por critério (terminal e resumo do GitHub Actions).
function report(root, errors) {
  const specs = readSpecs(root);
  const { tests, cited } = citedIds(root);
  const short = (t) => {
    const plain = t.replaceAll('**', '');
    return plain.length > 90 ? `${plain.slice(0, 89)}…` : plain;
  };
  const sections = specs.map((spec) => {
    const done = spec.criteria.filter((c) => c.done).length;
    const rows = spec.criteria.map((c) => {
      const files = c.id ? cited.get(c.id) : undefined;
      if (!c.id) return { ok: false, label: `(sem id) ${short(c.text)}`, detail: 'falta o id CA-NNN-XX' };
      if (c.done) return { ok: Boolean(files), label: `${c.id} ${short(c.text)}`, detail: files ? `feito, testado em ${files.join(', ')}` : 'marcado [x] sem teste' };
      if (spec.status === 'Concluída') return { ok: false, label: `${c.id} ${short(c.text)}`, detail: 'spec Concluída com critério aberto' };
      return { ok: null, label: `${c.id} ${short(c.text)}`, detail: files ? `a fazer (já citado em ${files.join(', ')})` : 'a fazer' };
    });
    return { title: `Spec ${spec.number}: ${spec.title} (${spec.status}; ${done} de ${spec.criteria.length} critérios feitos)`, rows };
  });
  const unknown = errors.filter((e) => e.rule === 'teste-cita-criterio-inexistente').length;
  sections.push({ title: `Testes em libs/ e apps/ (${tests} arquivos)`, rows: [
    { ok: unknown === 0, label: 'Todo id CA-NNN-XX citado num teste existe numa spec', detail: `${cited.size} ids citados` },
  ] });
  return sections;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const errors = checkAcceptance(root);
  printReport('check-acceptance: critérios de aceitação ligados a testes',
    '✓ critério feito e com teste que cita o id · ○ critério ainda a fazer (permitido enquanto a spec não está Concluída) · ✗ problema (ADR-0023).',
    report(root, errors));
  if (errors.length) {
    process.stderr.write(`${formatErrors(errors)}\n\ncheck-acceptance: ${errors.length} problema(s).\n`);
    process.exit(1);
  }
  process.stdout.write('check-acceptance: ok\n');
}
