// Fonte única de verdade do design do Rotininha (ADR-0005).
// Valores iniciais provisórios: ajuste aqui e os dois apps mudam juntos.

export const palette = {
  white: '#ffffff',
  black: '#0b0b0f',
  gray50: '#f7f7f8',
  gray100: '#ececef',
  gray300: '#c4c4cc',
  gray500: '#80808c',
  gray700: '#45454f',
  gray900: '#1c1c22',
  green500: '#2f9e6e',
  green600: '#24805a',
  amber500: '#e5a019',
  red500: '#d64545',
} as const;

/** Cores com significado. Componentes usam estas, não a paleta. */
export const colors = {
  background: palette.white,
  surface: palette.gray50,
  border: palette.gray100,
  text: palette.gray900,
  textMuted: palette.gray500,
  primary: palette.green500,
  primaryPressed: palette.green600,
  onPrimary: palette.white,
  warning: palette.amber500,
  danger: palette.red500,
} as const;

/** Escala de espaçamento em pixels (web) / pontos (mobile). */
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 4,
  md: 8,
  lg: 16,
  full: 9999,
} as const;

export const fontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  bold: '700',
} as const;

export const lineHeights = {
  tight: 1.2,
  normal: 1.5,
} as const;

export const tokens = { colors, spacing, radii, fontSizes, fontWeights, lineHeights } as const;

export type Tokens = typeof tokens;
export type ColorToken = keyof typeof colors;
export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radii;
export type FontSizeToken = keyof typeof fontSizes;
