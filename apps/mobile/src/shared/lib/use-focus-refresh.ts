import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

export interface FocusRefresh<T> {
  readonly data: T | null;
  readonly error: unknown;
  /** Primeira carga, sem dados ainda. */
  readonly loading: boolean;
  /** Recarga pedida pela pessoa (puxar para atualizar). */
  readonly refreshing: boolean;
  refresh(): Promise<void>;
  /** Troca os dados pela resposta de uma ação (as ações do Meu dia devolvem o dia atualizado). */
  replace(data: T): void;
}

/**
 * Carrega dados da API e recarrega quando a tela ganha foco, quando o app volta ao primeiro plano e no
 * puxar para atualizar (ADR-0021, ADR-0031). Não há polling: o que mudou no web aparece ao atualizar.
 * `load` precisa ser estável (função do módulo ou `useCallback`), senão a tela recarrega a cada render.
 */
export function useFocusRefresh<T>(load: () => Promise<T>): FocusRefresh<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setData(await load());
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void fetchData();
    }, [fetchData]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void fetchData();
    });
    return () => subscription.remove();
  }, [fetchData]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const replace = useCallback((next: T) => {
    setData(next);
    setError(null);
  }, []);

  return { data, error, loading, refreshing, refresh, replace };
}
