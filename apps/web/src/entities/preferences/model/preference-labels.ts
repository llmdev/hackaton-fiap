import type { ColorMode, FontSizeLevel, Palette } from '@rotininha/core';

// Nomes das Preferências de acessibilidade na voz do design system (ADR-0022). Só apresentação.

export const FONT_SIZE_LABELS: Record<FontSizeLevel, string> = { 1: 'Padrão', 2: 'Grande', 3: 'Maior', 4: 'Máxima' };

export const COLOR_MODE_LABELS: Record<ColorMode, string> = { light: 'Claro', dark: 'Escuro' };

export const PALETTE_LABELS: Record<Palette, string> = { sol: 'Sol', mar: 'Mar', bosque: 'Bosque' };

/** Opções prontas para um Segmented, na ordem do core. */
export function labelOptions<Value extends string | number>(values: readonly Value[], labels: Record<Value, string>) {
  return values.map((value) => ({ value: String(value), label: labels[value] }));
}
