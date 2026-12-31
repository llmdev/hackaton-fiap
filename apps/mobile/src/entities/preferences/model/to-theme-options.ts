import type { AccessibilityPreferencesDto } from '@rotininha/contracts';
import { resolveThemeId, type FontScaleLevel, type ThemeId } from '@rotininha/design-tokens';

export interface ThemeOptions {
  themeId: ThemeId;
  fontScale: FontScaleLevel;
  reading: boolean;
}

/**
 * Preferências da Criança → opções do ThemeProvider (ADR-0033): tema do DS (paleta, modo e contraste),
 * nível de fonte (somado à escala do sistema, que o app nunca desliga) e fonte de leitura.
 */
export function toThemeOptions(preferences: AccessibilityPreferencesDto): ThemeOptions {
  return { themeId: resolveThemeId(preferences), fontScale: preferences.fontSize, reading: preferences.dyslexiaFont };
}

/** Ícones da barra de status: claros sobre os temas escuros, escuros sobre os claros. */
export function statusBarStyle(themeId: ThemeId): 'light' | 'dark' {
  return themeId.endsWith('-escuro') ? 'light' : 'dark';
}
