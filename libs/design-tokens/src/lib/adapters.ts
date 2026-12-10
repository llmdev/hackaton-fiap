import { tokens } from './tokens.ts';

const kebab = (value: string): string => value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/**
 * Adaptador web: variáveis CSS (`--color-primary`, `--spacing-md` …).
 * Uso no Next.js: injete `toCssVariables()` num `<style>` dentro de `:root` e use `var(--color-primary)` no CSS.
 */
export function toCssVariables(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [name, value] of Object.entries(tokens.colors)) vars[`--color-${kebab(name)}`] = value;
  for (const [name, value] of Object.entries(tokens.spacing)) vars[`--spacing-${kebab(name)}`] = `${value}px`;
  for (const [name, value] of Object.entries(tokens.radii)) vars[`--radius-${kebab(name)}`] = `${value}px`;
  for (const [name, value] of Object.entries(tokens.fontSizes)) vars[`--font-size-${kebab(name)}`] = `${value}px`;
  for (const [name, value] of Object.entries(tokens.fontWeights)) vars[`--font-weight-${kebab(name)}`] = value;
  for (const [name, value] of Object.entries(tokens.lineHeights)) vars[`--line-height-${kebab(name)}`] = String(value);
  return vars;
}

/** Bloco CSS pronto para `:root`. */
export function toCssRootBlock(): string {
  const body = Object.entries(toCssVariables())
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');
  return `:root {\n${body}\n}`;
}

/**
 * Adaptador mobile: tema para StyleSheet do React Native.
 * Números já estão em pontos; `lineHeight` no React Native é absoluto, então é calculado por tamanho de fonte.
 */
export const nativeTheme = {
  colors: tokens.colors,
  spacing: tokens.spacing,
  radii: tokens.radii,
  fontSizes: tokens.fontSizes,
  fontWeights: tokens.fontWeights,
  lineHeight: (fontSize: number, kind: keyof typeof tokens.lineHeights = 'normal'): number =>
    Math.round(fontSize * tokens.lineHeights[kind]),
} as const;
