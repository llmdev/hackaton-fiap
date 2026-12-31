import { DomainError } from '../../shared/domain-error.ts';

// Preferências de acessibilidade de uma Criança (ADR-0022, spec 002, RF09). Ficam no servidor e o app
// as aplica pelo tema em qualquer Aparelho vinculado. "Entrar sem desenho" também é uma preferência,
// mas mora na credencial da Criança (ADR-0030) e não entra aqui.

/** Tamanho da fonte em 4 níveis, somados à escala de fonte do sistema. */
export const FONT_SIZE_LEVELS = [1, 2, 3, 4] as const;
export type FontSizeLevel = (typeof FONT_SIZE_LEVELS)[number];

export const CONTRASTS = ['standard', 'high'] as const;
export type Contrast = (typeof CONTRASTS)[number];

export const COLOR_MODES = ['light', 'dark'] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

/** Paletas do design system (cada uma tem um tema claro e um escuro; o alto contraste é à parte). */
export const PALETTES = ['sol', 'mar', 'bosque'] as const;
export type Palette = (typeof PALETTES)[number];

export interface AccessibilityPreferences {
  readonly fontSize: FontSizeLevel;
  readonly contrast: Contrast;
  readonly colorMode: ColorMode;
  readonly palette: Palette;
  /** Fonte facilitada para dislexia. */
  readonly dyslexiaFont: boolean;
  /** Uma ação por tela. */
  readonly simpleMode: boolean;
  /** Soma-se ao pedido de menos movimento do sistema: qualquer um dos dois desliga as animações. */
  readonly reducedMotion: boolean;
  readonly sound: boolean;
}

export type PreferenceName = keyof AccessibilityPreferences;

/** Preferências de quem ainda não teve nada configurado. */
export const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  fontSize: 1,
  contrast: 'standard',
  colorMode: 'light',
  palette: 'sol',
  dyslexiaFont: false,
  simpleMode: false,
  reducedMotion: false,
  sound: true,
};

/** Mudanças pedidas, ainda sem validar: os valores podem vir de fora (API, formulário). */
export type PreferenceChanges = { readonly [Name in PreferenceName]?: unknown };

const oneOf =
  <T>(values: readonly T[]) =>
  (value: unknown): value is T =>
    values.includes(value as T);
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

const VALIDATORS: Record<PreferenceName, (value: unknown) => boolean> = {
  fontSize: oneOf(FONT_SIZE_LEVELS),
  contrast: oneOf(CONTRASTS),
  colorMode: oneOf(COLOR_MODES),
  palette: oneOf(PALETTES),
  dyslexiaFont: isBoolean,
  simpleMode: isBoolean,
  reducedMotion: isBoolean,
  sound: isBoolean,
};

export function isPreferenceName(name: string): name is PreferenceName {
  return Object.hasOwn(VALIDATORS, name);
}

/**
 * Aplica as mudanças sobre as preferências atuais. Valor fora do permitido (ou nome desconhecido)
 * é recusado com `preferences.invalid`, sem aplicar nada.
 */
export function applyPreferenceChanges(current: AccessibilityPreferences, changes: PreferenceChanges): AccessibilityPreferences {
  const next: Record<string, unknown> = { ...current };
  for (const [name, value] of Object.entries(changes)) {
    if (value === undefined) continue;
    if (!isPreferenceName(name) || !VALIDATORS[name](value)) {
      throw new DomainError('preferences.invalid', 'Essa opção de acessibilidade não existe.');
    }
    next[name] = value;
  }
  return next as unknown as AccessibilityPreferences;
}
