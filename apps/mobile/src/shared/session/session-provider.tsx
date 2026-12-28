import type { MeResponse } from '@rotininha/contracts';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, api, authClient, clearDeviceToken, postAuth, readDeviceToken, saveDeviceToken } from '../api/index.ts';

/**
 * Estado de acesso do aparelho (ADR-0017): se está vinculado e quem está na sessão (Responsável ou
 * Criança). As telas leem daqui e chamam as ações; quem guarda cookie e token é a camada `api`.
 */
export interface AccessState {
  readonly loading: boolean;
  /** Se o aparelho tem um token de vínculo guardado. */
  readonly deviceLinked: boolean;
  readonly me: MeResponse | null;
}

export interface AccessActions {
  refresh(): Promise<void>;
  signInGuardian(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  linkDevice(): Promise<void>;
  unlinkDevice(): Promise<void>;
  signInWithPattern(childId: string, pattern: number[]): Promise<void>;
  signInWithoutPattern(childId: string): Promise<void>;
}

export type Access = AccessState & AccessActions;

const AccessContext = createContext<Access | null>(null);

export function AccessProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AccessState>({ loading: true, deviceLinked: false, me: null });

  const refresh = useCallback(async () => {
    const token = await readDeviceToken();
    const me = await api.me().catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    });
    setState({ loading: false, deviceLinked: token !== null, me });
  }, []);

  useEffect(() => {
    refresh().catch(() => setState((current) => ({ ...current, loading: false })));
  }, [refresh]);

  const actions = useMemo<AccessActions>(
    () => ({
      refresh,
      async signInGuardian(email, password) {
        await postAuth('/sign-in/email', { email, password });
        await refresh();
      },
      async signOut() {
        await authClient.signOut().catch(() => undefined);
        await refresh();
      },
      async linkDevice() {
        // Um vínculo antigo deste aparelho deixa de valer antes do novo.
        if (await readDeviceToken()) await api.unlinkDevice().catch(() => undefined);
        const { token } = await api.linkDevice();
        await saveDeviceToken(token);
        await refresh();
      },
      async unlinkDevice() {
        await api.unlinkDevice();
        await clearDeviceToken();
        await refresh();
      },
      async signInWithPattern(childId, pattern) {
        await postAuth('/sign-in/pattern', { childId, pattern });
        await refresh();
      },
      async signInWithoutPattern(childId) {
        await postAuth('/sign-in/child', { childId });
        await refresh();
      },
    }),
    [refresh],
  );

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess(): Access {
  const access = useContext(AccessContext);
  if (!access) throw new Error('useAccess precisa estar dentro de <AccessProvider>.');
  return access;
}
