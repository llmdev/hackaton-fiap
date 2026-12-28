import { createApiClient } from '@rotininha/api-client';
import { DEVICE_TOKEN_HEADER } from '@rotininha/contracts';
import { API_URL } from '../config/index.ts';
import { authClient } from './auth-client.ts';
import { readDeviceToken } from './device-token.ts';

/** Cabeçalhos de todo pedido do app: o cookie da sessão e o token do aparelho, quando existem. */
export async function requestHeaders(): Promise<Record<string, string>> {
  const [cookie, deviceToken] = await Promise.all([authClient.getCookie(), readDeviceToken()]);
  return { ...(cookie ? { cookie } : {}), ...(deviceToken ? { [DEVICE_TOKEN_HEADER]: deviceToken } : {}) };
}

/** Cliente da API do web (Route Handlers em apps/web/app/api). */
export const api = createApiClient({ baseUrl: API_URL, headers: requestHeaders });

/** Erro de um endpoint do Better Auth, com o código estável que o servidor mandou. */
export class AuthRequestError extends Error {
  readonly code: string;
  readonly lockedUntil: string | null;

  constructor(code: string, message: string, lockedUntil: string | null = null) {
    super(message);
    this.name = 'AuthRequestError';
    this.code = code;
    this.lockedUntil = lockedUntil;
  }
}

interface AuthErrorBody {
  code?: string;
  message?: string;
  lockedUntil?: string;
}

/** POST num endpoint do Better Auth pelo cliente do Expo (que grava o cookie da resposta). */
export async function postAuth(path: string, body: Record<string, unknown>): Promise<void> {
  const headers = await requestHeaders();
  const { error } = await authClient.$fetch<unknown>(path, { method: 'POST', body, headers });
  if (error) {
    const detail = error as AuthErrorBody & { status?: number };
    throw new AuthRequestError(detail.code ?? 'auth.failed', detail.message ?? '', detail.lockedUntil ?? null);
  }
}
