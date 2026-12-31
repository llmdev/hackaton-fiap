import {
  colorsByTheme,
  defaultThemeId,
  fontFamilies,
  radius,
  shadowsByTheme,
  size,
  spacing,
  themes,
  typeStyles,
  type ColorName,
  type FontRole,
  type ShadowName,
  type ThemeId,
  type TypeStyleName,
} from './generated.ts';

// Regras de acessibilidade do design system (project/README.md, seções 5 e 8), que não estão no tokens.json.

/** Níveis de tamanho de fonte escolhidos por criança (RF09): `data-font-size="1..4"`. */
export const fontScales = { 1: 1, 2: 1.125, 3: 1.25, 4: 1.5 } as const;
export type FontScaleLevel = keyof typeof fontScales;

/** Fonte facilitada para dislexia (`data-font="leitura"`): mais espaço entre letras, palavras e linhas. */
export const readingFont = { letterSpacingEm: 0.02, wordSpacingEm: 0.08, bodyLineHeight: 1.7 } as const;

/** 1rem em px, para o mobile (que não tem rem). */
export const ROOT_FONT_SIZE_PX = 16;

export function isThemeId(value: unknown): value is ThemeId {
  return themes.some((t) => t.id === value);
}

/** Paletas do DS: os temas claros que não são o alto contraste (cada uma tem a versão `-escuro`). */
export type ThemePalette = Exclude<ThemeId, `${string}-escuro` | 'contraste'>;

export interface ThemeChoice {
  palette: ThemePalette;
  colorMode: 'light' | 'dark';
  contrast: 'standard' | 'high';
}

/**
 * Tema do DS a partir das preferências da criança (ADR-0033): o alto contraste vence a paleta
 * (`contraste` ou `contraste-escuro`); senão vale a paleta, com `-escuro` no modo escuro.
 */
export function resolveThemeId({ palette, colorMode, contrast }: ThemeChoice): ThemeId {
  const dark = colorMode === 'dark';
  if (contrast === 'high') return dark ? 'contraste-escuro' : 'contraste';
  return dark ? `${palette}-escuro` : palette;
}

// ───────────────────────── Web ─────────────────────────

export interface CssOptions {
  /**
   * Primeira fonte de cada pilha. Use quando a fonte é carregada com nome gerado (ex.: next/font):
   * `{ sans: 'var(--font-nunito)' }` vira `--font-sans: var(--font-nunito), "Segoe UI", system-ui, sans-serif`.
   */
  faces?: Partial<Record<FontRole, string>>;
}

const withFace = (stack: string, face: string | undefined) => (face ? [face, ...stack.split(',').slice(1)].join(',') : stack);

const block = (selector: string, vars: Record<string, string | number>) =>
  `${selector} {\n${Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')}\n}`;

/** Variáveis de cor e sombra de um tema, com os mesmos nomes do design system (`--primary`, `--ink`, `--shadow-1` …). */
export function themeCssVariables(themeId: ThemeId): Record<string, string> {
  return {
    ...Object.fromEntries(Object.entries(colorsByTheme[themeId]).map(([name, value]) => [`--${name}`, value])),
    ...Object.fromEntries(Object.entries(shadowsByTheme[themeId]).map(([name, value]) => [`--${name}`, value])),
  };
}

/**
 * Folha de estilo com todos os tokens, compatível com o CSS dos componentes do design system:
 * - escalas em `:root` (`--space-*`, `--radius-*`, `--target-*`, `--icon-*`, `--font-*`, `--type-*`);
 * - um bloco por tema em `[data-theme="…"]` (o padrão também vale em `:root`);
 * - `html[data-font-size]` e `html[data-font="leitura"]`.
 */
export function toCss(options: CssOptions = {}): string {
  const scales: Record<string, string | number> = {};
  for (const [name, value] of Object.entries({ ...spacing, ...radius, ...size })) scales[`--${name}`] = `${value}px`;
  for (const [role, stack] of Object.entries(fontFamilies)) scales[`--font-${role}`] = withFace(stack, options.faces?.[role as FontRole]);
  for (const [name, style] of Object.entries(typeStyles)) {
    scales[`--type-${name}-family`] = `var(--font-${style.family})`;
    scales[`--type-${name}-size`] = `${style.fontSizeRem}rem`;
    scales[`--type-${name}-line-height`] = style.lineHeight;
    scales[`--type-${name}-weight`] = style.fontWeight;
    scales[`--type-${name}-letter-spacing`] = `${style.letterSpacingEm}em`;
  }

  const themeBlocks = themes.map((t) =>
    block(t.id === defaultThemeId ? `:root,\n[data-theme="${t.id}"]` : `[data-theme="${t.id}"]`, themeCssVariables(t.id)),
  );

  const fontSizeBlocks = Object.entries(fontScales)
    .filter(([level]) => level !== '1')
    .map(([level, factor]) => block(`html[data-font-size="${level}"]`, { 'font-size': `${factor * 100}%` }));

  const reading = block('html[data-font="leitura"]', {
    '--font-sans': 'var(--font-leitura)',
    '--font-display': 'var(--font-leitura)',
    'letter-spacing': `${readingFont.letterSpacingEm}em`,
    'word-spacing': `${readingFont.wordSpacingEm}em`,
  });

  return [block(':root', scales), ...themeBlocks, ...fontSizeBlocks, reading].join('\n\n');
}

// ───────────────────────── Mobile ─────────────────────────

/**
 * Nomes das fontes registradas no app mobile (expo-font), por papel e peso.
 * No React Native cada peso é uma família separada; por isso o estilo usa `fontFamily` e não `fontWeight`.
 */
export const nativeFontFamilies = {
  display: { 500: 'Poppins_500Medium', 700: 'Poppins_700Bold' },
  sans: { 500: 'Nunito_500Medium', 600: 'Nunito_600SemiBold', 700: 'Nunito_700Bold', 800: 'Nunito_800ExtraBold' },
  leitura: { 400: 'Lexend_400Regular', 600: 'Lexend_600SemiBold', 700: 'Lexend_700Bold' },
} as const satisfies Record<FontRole, Record<number, string>>;

function nativeFamily(role: FontRole, weight: number): string {
  const options = nativeFontFamilies[role] as Record<number, string>;
  const closest = Object.keys(options)
    .map(Number)
    .reduce((best, w) => (Math.abs(w - weight) < Math.abs(best - weight) ? w : best));
  return options[closest] ?? Object.values(options)[0] ?? 'System';
}

export interface NativeTextStyle {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
}

export interface NativeThemeOptions {
  themeId?: ThemeId;
  fontScale?: FontScaleLevel;
  /** Fonte facilitada para dislexia. */
  reading?: boolean;
}

export interface NativeTheme {
  id: ThemeId;
  colors: Record<ColorName, string>;
  /** Sombras como string CSS (`boxShadow` do React Native). Vazias no alto contraste. */
  shadows: Record<ShadowName, string | undefined>;
  spacing: typeof spacing;
  radius: typeof radius;
  size: typeof size;
  text: Record<TypeStyleName, NativeTextStyle>;
}

/** Tema pronto para StyleSheet, já com a escala de fonte e a fonte facilitada aplicadas. */
export function createNativeTheme({ themeId = defaultThemeId, fontScale = 1, reading = false }: NativeThemeOptions = {}): NativeTheme {
  const factor = fontScales[fontScale];
  const text = Object.fromEntries(
    Object.entries(typeStyles).map(([name, style]) => {
      const role: FontRole = reading ? 'leitura' : style.family;
      const fontSize = Math.round(style.fontSizeRem * ROOT_FONT_SIZE_PX * factor);
      const lineHeightRatio = reading && style.family === 'sans' ? Math.max(style.lineHeight, readingFont.bodyLineHeight) : style.lineHeight;
      const letterSpacingEm = style.letterSpacingEm + (reading ? readingFont.letterSpacingEm : 0);
      return [
        name,
        {
          fontFamily: nativeFamily(role, style.fontWeight),
          fontSize,
          lineHeight: Math.round(fontSize * lineHeightRatio),
          letterSpacing: Number((letterSpacingEm * fontSize).toFixed(2)),
        },
      ];
    }),
  ) as Record<TypeStyleName, NativeTextStyle>;

  const shadows = Object.fromEntries(
    Object.entries(shadowsByTheme[themeId]).map(([name, value]) => [name, value === 'none' ? undefined : value]),
  ) as Record<ShadowName, string | undefined>;

  return { id: themeId, colors: colorsByTheme[themeId], shadows, spacing, radius, size, text };
}
