import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

// Teste negativo do sensor do FSD (ADR-0023; regra do harness: todo sensor novo prova que dispara).
// Faz o lint de arquivos virtuais que importam arquivos reais do app, com o eslint.config.mjs do mobile.
// O ESLint roda num processo Node à parte, com o ambiente limpo: o NODE_PATH que o Vitest herda do pnpm
// (com node_modules/.pnpm/node_modules) faz o eslint-plugin-boundaries ignorar a captura da slice
// ({{ from.element.captured.slice }}) e deixar passar import entre slices. O lint de verdade (nx lint, hooks)
// não tem esse NODE_PATH e pega a violação. Ver docs/harness/aprendizados.md.

interface Case {
  filePath: string;
  code: string;
}

const cases = {
  widgetToPage: { filePath: 'src/widgets/app-header/ui/bad.tsx', code: "export { MyDayPage } from '../../../pages/my-day/index.ts';\n" },
  widgetToOtherWidget: { filePath: 'src/widgets/other/ui/bad.tsx', code: "export { AppHeader } from '../../app-header/index.ts';\n" },
  routerToWidget: { filePath: 'src/app/bad.tsx', code: "export { AppHeader } from '../widgets/app-header/index.ts';\n" },
  pageToWidget: { filePath: 'src/pages/other/ui/ok.tsx', code: "export { AppHeader } from '../../../widgets/app-header/index.ts';\n" },
  sameSlice: { filePath: 'src/widgets/app-header/ui/ok.tsx', code: "export { childMenu } from '../model/menu.ts';\n" },
  routerToPage: { filePath: 'src/app/ok.tsx', code: "export { MyDayPage } from '../pages/my-day/index.ts';\n" },
} satisfies Record<string, Case>;

type CaseName = keyof typeof cases;

const LINT_SCRIPT = `
import { ESLint } from 'eslint';
const cases = JSON.parse(process.argv[1]);
const eslint = new ESLint({ cwd: process.cwd() });
const out = {};
for (const [name, { filePath, code }] of Object.entries(cases)) {
  const [result] = await eslint.lintText(code, { filePath });
  out[name] = result.messages.filter((m) => m.ruleId === 'boundaries/dependencies').map((m) => m.message);
}
process.stdout.write(JSON.stringify(out));
`;

let errors: Record<CaseName, string[]>;

beforeAll(() => {
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', LINT_SCRIPT, JSON.stringify(cases)], {
    cwd: resolve(import.meta.dirname, '..'),
    encoding: 'utf8',
    env: { PATH: process.env['PATH'], SystemRoot: process.env['SystemRoot'] },
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  errors = JSON.parse(output) as Record<CaseName, string[]>;
}, 60_000);

describe('sensor do FSD (eslint-plugin-boundaries)', () => {
  it('bloqueia uma camada importando outra de cima (widget → page), com mensagem que diz como corrigir', () => {
    expect(errors.widgetToPage).toHaveLength(1);
    expect(errors.widgetToPage[0]).toContain('widgets não pode importar pages');
    expect(errors.widgetToPage[0]).toContain('COMO CORRIGIR');
  });

  it('bloqueia uma slice importando outra da mesma camada (widget → widget)', () => {
    expect(errors.widgetToOtherWidget).toHaveLength(1);
  });

  it('bloqueia o roteador importando algo que não é page nem provider', () => {
    expect(errors.routerToWidget).toHaveLength(1);
  });

  it('permite importar camadas de baixo e a própria slice', () => {
    expect(errors.pageToWidget).toEqual([]);
    expect(errors.sameSlice).toEqual([]);
    expect(errors.routerToPage).toEqual([]);
  });
});
