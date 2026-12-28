import { createContext, useContext, useMemo, type ReactNode } from 'react';

// Preferências de acessibilidade que não são tema (ADR-0022, ADR-0033): modo simples, som e movimento
// reduzido. O app as passa por props; as telas e os componentes leem pelos hooks.

export interface AccessibilityPreferencesValue {
  /** Uma ação por tela. */
  simpleMode: boolean;
  sound: boolean;
  /** Pedido da criança, somado ao do sistema em `useReduceMotion`. */
  reducedMotion: boolean;
}

const DEFAULTS: AccessibilityPreferencesValue = { simpleMode: false, sound: true, reducedMotion: false };

const AccessibilityPreferencesContext = createContext<AccessibilityPreferencesValue>(DEFAULTS);

export type AccessibilityPreferencesProviderProps = Partial<AccessibilityPreferencesValue> & { children: ReactNode };

export function AccessibilityPreferencesProvider({ simpleMode = false, sound = true, reducedMotion = false, children }: AccessibilityPreferencesProviderProps) {
  const value = useMemo(() => ({ simpleMode, sound, reducedMotion }), [simpleMode, sound, reducedMotion]);
  return <AccessibilityPreferencesContext.Provider value={value}>{children}</AccessibilityPreferencesContext.Provider>;
}

export function useAccessibilityPreferences(): AccessibilityPreferencesValue {
  return useContext(AccessibilityPreferencesContext);
}

/** Modo simples: a tela mostra só a ação da vez. */
export function useSimpleMode(): boolean {
  return useAccessibilityPreferences().simpleMode;
}

/** Som ligado: quem toca um som confere antes. */
export function useSoundEnabled(): boolean {
  return useAccessibilityPreferences().sound;
}
