import { colors, palette, spacing } from './tokens.ts';
import { nativeTheme, toCssRootBlock, toCssVariables } from './adapters.ts';

describe('design tokens', () => {
  it('cores semânticas só usam valores da paleta', () => {
    const paletteValues = new Set<string>(Object.values(palette));
    for (const value of Object.values(colors)) expect(paletteValues.has(value)).toBe(true);
  });

  it('a escala de espaçamento é crescente', () => {
    const values = Object.values(spacing);
    expect([...values].sort((a, b) => a - b)).toEqual(values);
  });
});

describe('adaptador web', () => {
  it('gera variáveis CSS em kebab-case com unidade', () => {
    const vars = toCssVariables();
    expect(vars['--color-primary']).toBe(colors.primary);
    expect(vars['--color-text-muted']).toBe(colors.textMuted);
    expect(vars['--spacing-md']).toBe('16px');
  });

  it('gera um bloco :root', () => {
    expect(toCssRootBlock()).toMatch(/^:root \{\n {2}--color-background: #ffffff;/);
  });
});

describe('adaptador mobile', () => {
  it('calcula line-height absoluto', () => {
    expect(nativeTheme.lineHeight(16)).toBe(24);
    expect(nativeTheme.lineHeight(20, 'tight')).toBe(24);
  });
});
