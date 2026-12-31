#!/usr/bin/env node
// Ponte entre os hooks do Claude Code (.claude/settings.json) e os sensores do harness.
// Modos:
//   post-edit  (PostToolUse em Edit|Write): checa o arquivo recém-editado.
//   stop       (Stop): checa tudo o que mudou antes de o agente encerrar o turno.
// Saída com código 2 devolve a mensagem ao agente para que ele corrija (ver docs/harness/README.md).

import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDocs, formatErrors } from './check-docs.mjs';
import { checkAcceptance, formatErrors as formatAcceptance } from './check-acceptance.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const mode = process.argv[2];

function readInput() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function fail(title, body) {
  process.stderr.write(`[harness] ${title}\n\n${body}\n`);
  process.exit(2);
}

function run(cmd, args) {
  // Sem daemon/TUI do Nx e sem stdin: em hooks não há terminal interativo, e o daemon travava no Windows.
  const r = spawnSync([cmd, ...args].join(' '), {
    cwd: root,
    encoding: 'utf8',
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 240_000,
    env: { ...process.env, NX_DAEMON: 'false', NX_TUI: 'false', NX_NO_CLOUD: 'true' },
  });
  if (r.error?.code === 'ETIMEDOUT') return { ok: false, output: `Tempo esgotado (240s) rodando: ${cmd} ${args.join(' ')}` };
  return { ok: r.status === 0, output: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
}

const hasWorkspace = () => existsSync(resolve(root, 'nx.json')) && existsSync(resolve(root, 'node_modules'));
const hasGitHead = () => run('git', ['rev-parse', '--verify', 'HEAD']).ok;
const tail = (text, lines = 80) => text.split('\n').slice(-lines).join('\n');

function docsSensor() {
  const errors = checkDocs(root);
  if (errors.length) {
    fail(`check-docs encontrou ${errors.length} problema(s). Corrija antes de continuar:`, formatErrors(errors));
  }
}

// Critérios de aceitação ligados a testes (ADR-0023).
function acceptanceSensor() {
  const errors = checkAcceptance(root);
  if (errors.length) {
    fail(`check-acceptance encontrou ${errors.length} problema(s). Corrija antes de continuar:`, formatAcceptance(errors));
  }
}

// Commit só em feature branch <tipo>/<descricao> (ADR-0015).
const BRANCH = /^(feature|fix|docs|chore|refactor)\/[a-z0-9]+(-[a-z0-9]+)*$/;
function branchSensor() {
  const r = run('git', ['symbolic-ref', '--short', '-q', 'HEAD']);
  const branch = r.output.trim();
  if (!r.ok || !branch) return; // HEAD destacado (rebase, bisect): nada a checar
  if (branch === 'main') {
    fail('Commit direto na `main` é proibido (ADR-0015).', 'COMO CORRIGIR: crie uma branch antes de commitar: `git switch -c <tipo>/<descricao-em-kebab-case>` (tipo: feature, fix, docs, chore ou refactor). As mudanças não commitadas vão junto.');
  }
  if (!BRANCH.test(branch)) {
    fail(`O nome da branch "${branch}" não segue o padrão <tipo>/<descricao> (ADR-0015).`, 'COMO CORRIGIR: renomeie com `git branch -m <tipo>/<descricao-em-kebab-case>`, com tipo feature, fix, docs, chore ou refactor.');
  }
}

function postEdit(input) {
  const file = input.tool_input?.file_path ?? input.tool_response?.filePath;
  if (!file) return;
  const rel = relative(root, resolve(file)).replaceAll('\\', '/');
  if (rel.startsWith('..')) return;

  if (rel.endsWith('.md') && (rel.startsWith('docs/') || rel === 'AGENTS.md' || rel === 'CLAUDE.md')) {
    docsSensor();
    if (rel.startsWith('docs/features/')) acceptanceSensor();
    return;
  }

  // Cor literal em CSS (Stylelint, ADR-0005/0010): só variáveis do design system.
  if (rel.endsWith('.css') && hasWorkspace()) {
    const styles = run('pnpm', ['exec', 'stylelint', '--allow-empty-input', `"${rel}"`]);
    if (!styles.ok) {
      fail(`Stylelint falhou em ${rel}. Use as variáveis do design system, sem desabilitar regras (AGENTS.md, seção 2):`, tail(styles.output));
    }
    return;
  }

  if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(rel) && hasWorkspace() && !rel.startsWith('scripts/harness/')) {
    const lint = run('pnpm', ['exec', 'eslint', '--no-warn-ignored', `"${rel}"`]);
    if (!lint.ok) {
      fail(`ESLint falhou em ${rel}. Corrija sem desabilitar regras (AGENTS.md, seção 2):`, tail(lint.output));
    }
  }
}

function stop(input) {
  if (input.stop_hook_active) return; // evita loop: o agente já está reagindo a este hook
  docsSensor();
  acceptanceSensor();
  nxSensors('Corrija antes de encerrar o turno');
}

// Lint (ESLint e Stylelint), typecheck e testes do que mudou desde o último commit (ou de tudo, se ainda não há commit).
function nxSensors(action) {
  if (!hasWorkspace()) return;
  // Mantém as referências de projeto do TypeScript em dia (geradas a partir dos imports).
  const sync = run('pnpm', ['nx', 'sync']);
  if (!sync.ok) fail('`nx sync` falhou. Rode `pnpm nx sync` e corrija o erro:', tail(sync.output));

  // Typecheck de verdade em todo projeto (ADR-0034): o @nx/js troca o alvo por um echo em alguns casos.
  const targets = run('node', ['scripts/harness/check-typecheck-targets.mjs']);
  if (!targets.ok) fail('check-typecheck-targets: algum projeto está sem typecheck de verdade. Corrija sem afrouxar o tsconfig:', tail(targets.output));

  const scope = hasGitHead() ? ['affected', '--base=HEAD'] : ['run-many'];
  const r = run('pnpm', ['nx', ...scope, '-t', 'lint', 'lint-styles', 'typecheck', 'test', '--outputStyle=static']);
  if (!r.ok) {
    fail(`Sensores do Nx falharam (lint, lint-styles, typecheck ou testes). ${action}. Não desabilite regras nem pule testes (AGENTS.md, seção 2):`, tail(r.output, 120));
  }
}

// Build de produção: pega erros que só o bundler vê (ex.: resolução de imports no Turbopack).
// O `build` do mobile é o EAS na nuvem, por isso fica de fora.
function buildSensor() {
  if (!hasWorkspace()) return;
  const scope = hasGitHead() ? ['affected', '--base=HEAD'] : ['run-many'];
  const r = run('pnpm', ['nx', ...scope, '-t', 'build', '--exclude=mobile', '--outputStyle=static']);
  if (!r.ok) fail('O build de produção falhou. Corrija antes de commitar:', tail(r.output, 120));
}

const input = mode === 'pre-commit' ? {} : readInput();
if (mode === 'post-edit') postEdit(input);
else if (mode === 'stop') stop(input);
else if (mode === 'pre-commit') {
  branchSensor();
  docsSensor();
  acceptanceSensor();
  nxSensors('Corrija antes de commitar');
  buildSensor();
} else {
  process.stderr.write(`[harness] modo desconhecido: ${mode ?? '(nenhum)'}. Use post-edit, stop ou pre-commit.\n`);
  process.exit(1);
}
