import type { AccessibilityPreferences } from '../../../domain/preferences/entities/accessibility-preferences.ts';

/** Preferências de acessibilidade por Criança (ADR-0022). Toda leitura e escrita é filtrada pela Família (ADR-0016). */
export interface PreferencesRepository {
  /** Nulo quando nada foi configurado ainda: quem chama usa `DEFAULT_PREFERENCES`. */
  find(familyId: string, childId: string): Promise<AccessibilityPreferences | null>;
  save(familyId: string, childId: string, preferences: AccessibilityPreferences): Promise<void>;
}
