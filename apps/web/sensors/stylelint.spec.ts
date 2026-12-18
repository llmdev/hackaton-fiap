// @vitest-environment node
// Testes negativos do sensor de cor literal em CSS (Stylelint, ADR-0005/0010): cada regra precisa disparar
// (docs/harness/aprendizados.md). Usa o stylelint.config.mjs da raiz, o mesmo do lint.
import stylelint from 'stylelint';
import { resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '..', '..', '..');

async function warnings(css: string): Promise<string[]> {
  const result = await stylelint.lint({
    code: css,
    codeFilename: resolve(repoRoot, 'apps/web/src/shared/probe.module.css'),
    cwd: repoRoot,
  });
  return (result.results[0]?.warnings ?? []).map((w) => `${w.rule}: ${w.text}`);
}

describe('sensor: cores literais em CSS (Stylelint)', () => {
  it.each([
    ['hex', '.a { color: #fff; }', 'color-no-hex'],
    ['hex de 8 dígitos', '.a { background: #2b2233cc; }', 'color-no-hex'],
    ['cor por nome', '.a { border-color: red; }', 'color-named'],
    ['a função rgb', '.a { box-shadow: 0 1px 2px rgb(0 0 0 / 0.2); }', 'function-disallowed-list'],
    ['a função hsl', '.a { color: hsl(10 50% 50%); }', 'function-disallowed-list'],
    ['a função oklch', '.a { color: oklch(0.7 0.1 30); }', 'function-disallowed-list'],
  ])('barra %s', async (_case, css, rule) => {
    const found = await warnings(css);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(new RegExp(`^${rule}: `));
    expect(found[0]).toMatch(/var\(--primary\)/);
  });

  it('aceita variáveis do design system e palavras-chave sem cor própria', async () => {
    const css = `.a {
      color: var(--ink);
      background: color-mix(in srgb, var(--primary-soft) 45%, transparent);
      border: 2px solid currentColor;
      outline-color: inherit;
    }`;
    expect(await warnings(css)).toEqual([]);
  });
});
