// @vitest-environment node
// Teste negativo do sensor de transação (ADR-0035; regra do harness: todo sensor novo prova que dispara).
// O ESLint roda num processo Node à parte, como o lint de verdade (docs/harness/aprendizados.md).
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const webRoot = resolve(import.meta.dirname, '..');

const cases = {
  repository: { filePath: 'src/server/infrastructure/task/probe.ts', code: 'export const run = (db: { transaction(fn: () => void): void }) => db.transaction(() => undefined);\n' },
  member: { filePath: 'src/server/probe.ts', code: 'export const run = (self: { db: { transaction(fn: () => void): void } }) => self.db.transaction(() => undefined);\n' },
  color: { filePath: 'src/server/probe-color.ts', code: "export const color = '#ff0000';\n" },
  helper: { filePath: 'src/server/infrastructure/db/transaction.ts', code: 'export const run = (db: { transaction(fn: () => void): void }) => db.transaction(() => undefined);\n' },
  allowed: { filePath: 'src/server/probe-ok.ts', code: 'export const run = (db: { select(): void }) => db.select();\n' },
};

const LINT_SCRIPT = `
import { ESLint } from 'eslint';
const cases = JSON.parse(process.argv[1]);
const eslint = new ESLint({ cwd: process.cwd() });
const out = {};
for (const [name, { filePath, code }] of Object.entries(cases)) {
  const [result] = await eslint.lintText(code, { filePath });
  out[name] = result.messages.filter((m) => m.ruleId === 'no-restricted-syntax').map((m) => m.message);
}
process.stdout.write(JSON.stringify(out));
`;

let errors: Record<keyof typeof cases, string[]>;

beforeAll(() => {
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', LINT_SCRIPT, JSON.stringify(cases)], {
    cwd: webRoot,
    // Ambiente limpo (só o necessário para o Node achar o ESLint); NODE_ENV é exigido pelos tipos do Next.
    env: { NODE_ENV: 'test', PATH: process.env['PATH'] ?? '', SystemRoot: process.env['SystemRoot'] ?? '' },
    encoding: 'utf8',
  });
  errors = JSON.parse(output) as Record<keyof typeof cases, string[]>;
}, 60_000);

describe('sensor: transação só pelo helper no web', () => {
  it.each(['repository', 'member'] as const)('barra .transaction( fora de transaction.ts (%s)', (name) => {
    expect(errors[name]).toEqual([expect.stringMatching(/^Transação aberta fora do helper\..*adr\/0035/)]);
  });

  it('continua barrando cor literal, que vem da raiz', () => {
    expect(errors.color).toEqual([expect.stringMatching(/^Cor literal em componente/)]);
  });

  it('permite no próprio helper e não dispara em outras chamadas', () => {
    expect(errors.helper).toEqual([]);
    expect(errors.allowed).toEqual([]);
  });
});
