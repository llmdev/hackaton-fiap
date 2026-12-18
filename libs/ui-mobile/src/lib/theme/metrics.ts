import type { NativeTheme } from '@rotininha/design-tokens';

// Medidas derivadas dos tokens que o tokens.json não traz prontas. Derivar daqui evita números soltos nos componentes.

/** Espessura de traço (bordas e barras do hambúrguer): meio passo de espaço, 2 px. */
export function strokeWidth(t: NativeTheme): number {
  return t.spacing['space-1'] / 2;
}

/** Opacidade do véu atrás de gavetas e diálogos, aplicada sobre a cor `ink`. */
export const SCRIM_OPACITY = 0.45;

/** Opacidade de um controle desabilitado, como no DS. */
export const DISABLED_OPACITY = 0.5;
