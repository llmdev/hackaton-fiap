import { defaultPreferences, type AccessibilityPreferencesDto, type UpdatePreferencesInput } from '@rotininha/contracts';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { readCachedPreferences, writeCachedPreferences } from '../model/preferences-cache.ts';

export interface PreferencesContextValue {
  /** Preferências em uso: as da Criança da sessão, ou as do padrão sem Criança. */
  readonly preferences: AccessibilityPreferencesDto;
  /** A Criança troca a paleta ou o som; o servidor recusa o resto (CA-002-12). */
  update(changes: UpdatePreferencesInput): Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/**
 * Preferências de acessibilidade da Criança da sessão (ADR-0022, ADR-0033). A cada entrada, aplica o
 * último valor guardado no aparelho e logo o troca pelo do servidor (CA-002-11): assim o tema é o mesmo
 * em qualquer Aparelho vinculado. Sem Criança na sessão (Responsável ou ninguém), valem as do padrão.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { me } = useAccess();
  const childId = me?.family?.role === 'crianca' ? me.user.id : null;
  const [preferences, setPreferences] = useState<AccessibilityPreferencesDto>(defaultPreferences);

  useEffect(() => {
    setPreferences(defaultPreferences);
    if (!childId) return undefined;
    let active = true;
    let fromServer = false;
    readCachedPreferences(childId)
      .then((cached) => {
        if (active && !fromServer && cached) setPreferences(cached);
      })
      .catch(() => undefined);
    api
      .myPreferences()
      .then(({ preferences: current }) => {
        fromServer = true;
        if (!active) return;
        setPreferences(current);
        void writeCachedPreferences(childId, current);
      })
      // Sem rede, fica o cache (ou o padrão); a próxima entrada tenta de novo.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [childId]);

  const update = useCallback(
    async (changes: UpdatePreferencesInput) => {
      const { preferences: saved } = await api.updateMyPreferences(changes);
      setPreferences(saved);
      if (childId) await writeCachedPreferences(childId, saved);
    },
    [childId],
  );

  const value = useMemo(() => ({ preferences, update }), [preferences, update]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences precisa estar dentro de <PreferencesProvider>.');
  return value;
}
