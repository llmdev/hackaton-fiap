import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import type { MyDayResponse } from '@rotininha/contracts';
import { ApiError, api } from '../../../shared/api/index.ts';
import { useFocusRefresh, type FocusRefresh } from '../../../shared/lib/use-focus-refresh.ts';
import { useAccess } from '../../../shared/session/index.ts';

const loadMyDay = () => api.myDay();

/**
 * Dados do "Meu dia": carregados ao abrir, ao voltar para a tela e ao puxar para atualizar (ADR-0031).
 * Sessão que caiu (401) volta para a porta de entrada, que decide entre o login e a escolha da criança.
 */
export function useMyDay(): FocusRefresh<MyDayResponse> {
  const day = useFocusRefresh(loadMyDay);
  const { refresh: refreshAccess } = useAccess();
  const router = useRouter();
  const sessionLost = day.error instanceof ApiError && (day.error.status === 401 || day.error.code === 'access.child-only');

  useEffect(() => {
    if (!sessionLost) return;
    void refreshAccess().finally(() => router.replace('/'));
  }, [sessionLost, refreshAccess, router]);

  return day;
}

/** "Segunda, 4 de janeiro", a partir da data do dia (AAAA-MM-DD, já em São Paulo). */
export function formatDayLabel(date: string): string {
  const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(`${date}T12:00:00Z`))
    .replace('-feira', '');
  return label.charAt(0).toLocaleUpperCase('pt-BR') + label.slice(1);
}
