// Transforma o tokens.json do design system Rotininha (artifact no claude.ai) em um módulo TypeScript tipado.
// Usado pelo script `scripts/generate.ts` e pelo teste que garante que `generated.ts` está em dia.

interface Themed<T> {
  [themeId: string]: T;
}

export interface DesignSystemJson {
  name: string;
  version: number;
  color: { themes: { id: string; name: string }[]; tokens: { name: string; value: Themed<string>; usage: string }[] };
  type: {
    fonts: { family: string; file: string; weight: string }[];
    families: Record<string, string>;
    groups: {
      name: string;
      family: string;
      styles: {
        name: string;
        fontSize: string;
        lineHeight: number;
        fontWeight: number;
        letterSpacing?: string;
        sample: string;
        usage: string;
      }[];
    }[];
  };
  spacing: { tokens: { name: string; value: string; usage: string }[] };
  radius: { tokens: { name: string; value: string; usage: string }[] };
  size: { tokens: { name: string; value: string; usage: string }[] };
  shadow: { tokens: { name: string; value: Themed<string>; usage: string }[] };
}

const px = (value: string): number => {
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(value);
  if (!match?.[1]) throw new Error(`Valor em px esperado, recebido "${value}"`);
  return Number(match[1]);
};

const unit = (value: string, suffix: 'rem' | 'em'): number => {
  const match = new RegExp(`^(-?\\d+(?:\\.\\d+)?)${suffix}$`).exec(value);
  if (!match?.[1]) throw new Error(`Valor em ${suffix} esperado, recebido "${value}"`);
  return Number(match[1]);
};

const literal = (value: unknown): string => JSON.stringify(value, null, 2).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:');

const scale = (tokens: { name: string; value: string }[]) => Object.fromEntries(tokens.map((t) => [t.name, px(t.value)]));
const usage = (tokens: { name: string; usage: string }[]) => Object.fromEntries(tokens.map((t) => [t.name, t.usage]));

export function buildSource(ds: DesignSystemJson): string {
  const themeIds = ds.color.themes.map((t) => t.id);
  for (const token of [...ds.color.tokens, ...ds.shadow.tokens]) {
    const missing = themeIds.filter((id) => !(id in token.value));
    if (missing.length) throw new Error(`Token "${token.name}" sem valor para: ${missing.join(', ')}`);
  }

  const byTheme = (tokens: { name: string; value: Themed<string> }[]) =>
    Object.fromEntries(themeIds.map((id) => [id, Object.fromEntries(tokens.map((t) => [t.name, t.value[id]]))]));

  const typeStyles = Object.fromEntries(
    ds.type.groups.flatMap((group) =>
      group.styles.map((s) => [
        s.name,
        {
          group: group.name,
          family: group.family,
          fontSizeRem: unit(s.fontSize, 'rem'),
          lineHeight: s.lineHeight,
          fontWeight: s.fontWeight,
          letterSpacingEm: s.letterSpacing ? unit(s.letterSpacing, 'em') : 0,
          usage: s.usage,
        },
      ]),
    ),
  );

  return `// GERADO por libs/design-tokens/scripts/generate.ts a partir de src/tokens.json (design system "${ds.name}" v${ds.version}).
// NÃO EDITE À MÃO: altere o design system no claude.ai, copie o tokens.json e rode \`pnpm nx run design-tokens:generate\`.

export const themes = ${literal(ds.color.themes)} as const;

export type ThemeId = (typeof themes)[number]['id'];

export const defaultThemeId: ThemeId = ${JSON.stringify(themeIds[0])};

export const colorsByTheme = ${literal(byTheme(ds.color.tokens))} as const satisfies Record<ThemeId, Record<string, string>>;

export type ColorName = keyof (typeof colorsByTheme)[ThemeId];

/** Para que serve cada cor, segundo o design system. Leia antes de escolher uma cor. */
export const colorUsage: Record<ColorName, string> = ${literal(usage(ds.color.tokens))};

export const shadowsByTheme = ${literal(byTheme(ds.shadow.tokens))} as const satisfies Record<ThemeId, Record<string, string>>;

export type ShadowName = keyof (typeof shadowsByTheme)[ThemeId];

/** Espaçamento em px (grade de 4px). */
export const spacing = ${literal(scale(ds.spacing.tokens))} as const;

export type SpacingName = keyof typeof spacing;

/** Raios em px. */
export const radius = ${literal(scale(ds.radius.tokens))} as const;

export type RadiusName = keyof typeof radius;

/** Tamanhos em px: áreas de toque e ícones. */
export const size = ${literal(scale(ds.size.tokens))} as const;

export type SizeName = keyof typeof size;

export const scaleUsage: Record<SpacingName | RadiusName | SizeName | ShadowName, string> = ${literal({
    ...usage(ds.spacing.tokens),
    ...usage(ds.radius.tokens),
    ...usage(ds.size.tokens),
    ...usage(ds.shadow.tokens),
  })};

/** Pilhas de fonte do design system, por papel. */
export const fontFamilies = ${literal(ds.type.families)} as const;

export type FontRole = keyof typeof fontFamilies;

/** Arquivos de fonte entregues com o design system (em libs/design-tokens/fonts). */
export const fontFiles = ${literal(ds.type.fonts.map((f) => ({ ...f, file: f.file.replace(/^fonts\//, '') })))} as const;

export const typeStyles = ${literal(typeStyles)} as const satisfies Record<
  string,
  { group: string; family: FontRole; fontSizeRem: number; lineHeight: number; fontWeight: number; letterSpacingEm: number; usage: string }
>;

export type TypeStyleName = keyof typeof typeStyles;
`;
}
