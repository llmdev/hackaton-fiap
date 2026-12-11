import { readFileSync } from 'node:fs';
import { buildSource, type DesignSystemJson } from './build-source.ts';
import { colorsByTheme, themes, type ColorName, type ThemeId } from './generated.ts';
import { createNativeTheme, toCss } from './adapters.ts';

const json = JSON.parse(readFileSync(new URL('../tokens.json', import.meta.url), 'utf8')) as DesignSystemJson;
const generated = readFileSync(new URL('./generated.ts', import.meta.url), 'utf8');

describe('sincronia com o design system', () => {
  it('generated.ts corresponde ao tokens.json (rode `pnpm nx run design-tokens:generate` se falhar)', () => {
    expect(generated.replace(/\r\n/g, '\n')).toBe(buildSource(json));
  });
});

// Regras de contraste prometidas no guia do design system (README, seção 4). WCAG 2.2 AA.
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const softs = (Object.keys(colorsByTheme.sol) as ColorName[]).filter((n) => n.endsWith('-soft'));
const pairs: [fg: ColorName, bg: ColorName, min: number][] = [
  ...(['ink', 'ink-muted'] as const).flatMap((fg) => (['bg', 'surface', 'surface-sunken'] as const).map((bg) => [fg, bg, 4.5] as [ColorName, ColorName, number])),
  ...softs.map((s) => ['ink', s, 4.5] as [ColorName, ColorName, number]),
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-hover', 4.5],
  ['on-accent', 'accent', 4.5],
  ...(['manha', 'tarde', 'noite', 'primary', 'accent'] as const).map((k) => [`${k}-ink`, `${k}-soft`, 4.5] as [ColorName, ColorName, number]),
  ...(['success', 'attention', 'seed', 'danger', 'info'] as const).flatMap((k) => [
    [k, 'surface', 4.5] as [ColorName, ColorName, number],
    [k, `${k}-soft`, 4.5] as [ColorName, ColorName, number],
  ]),
  ['primary', 'bg', 4.5],
  ['primary', 'surface', 4.5],
  ['accent', 'surface', 4.5],
  ['line-strong', 'bg', 3],
  ['line-strong', 'surface', 3],
  ['focus', 'bg', 3],
  ['focus', 'surface', 3],
  ['noite', 'surface', 3],
];

describe('contraste em todos os temas', () => {
  const cases = themes.flatMap((t) => pairs.map(([fg, bg, min]) => [t.id, fg, bg, min] as [ThemeId, ColorName, ColorName, number]));
  it.each(cases)('%s: %s sobre %s ≥ %s:1', (themeId, fg, bg, min) => {
    expect(contrast(colorsByTheme[themeId][fg], colorsByTheme[themeId][bg])).toBeGreaterThanOrEqual(min);
  });
});

describe('adaptador web', () => {
  const css = toCss();

  it('usa os nomes de variável do design system e aplica o tema padrão em :root', () => {
    expect(css).toContain(':root,\n[data-theme="sol"] {\n  --manha: #F5B82E;');
    expect(css).toContain('  --primary: #C24E1C;');
    expect(css).toContain('  --space-5: 24px;');
    expect(css).toContain('  --radius-md: 14px;');
    expect(css).toContain('  --target-kid: 64px;');
    expect(css).toContain('  --type-body-lg-size: 1.125rem;');
  });

  it('tem um bloco por tema e os modos de acessibilidade', () => {
    for (const t of themes) expect(css).toContain(`[data-theme="${t.id}"]`);
    expect(css).toContain('html[data-font-size="4"] {\n  font-size: 150%;');
    expect(css).toContain('html[data-font="leitura"]');
  });

  it('troca só a primeira fonte da pilha quando recebe faces', () => {
    expect(toCss({ faces: { sans: 'var(--font-nunito)' } })).toContain('--font-sans: var(--font-nunito), "Segoe UI", system-ui, sans-serif;');
  });
});

describe('adaptador mobile', () => {
  it('converte rem em px e escolhe a família pelo peso', () => {
    const theme = createNativeTheme();
    expect(theme.colors.primary).toBe('#C24E1C');
    expect(theme.text['body-lg']).toEqual({ fontFamily: 'Nunito_600SemiBold', fontSize: 18, lineHeight: 28, letterSpacing: 0 });
    expect(theme.text.display.fontFamily).toBe('Poppins_700Bold');
  });

  it('aplica o nível de fonte e a fonte facilitada', () => {
    const theme = createNativeTheme({ fontScale: 4, reading: true });
    expect(theme.text.body.fontSize).toBe(24);
    expect(theme.text.body.fontFamily).toMatch(/^Lexend_/);
    expect(theme.text.body.lineHeight).toBe(Math.round(24 * 1.7));
  });

  it('não tem sombra no alto contraste', () => {
    expect(createNativeTheme({ themeId: 'contraste' }).shadows['shadow-1']).toBeUndefined();
  });
});
