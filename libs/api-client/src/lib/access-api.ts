import {
  deviceChildrenResponseSchema,
  linkDeviceResponseSchema,
  type DeviceChildrenResponse,
  type LinkDeviceResponse,
} from '@rotininha/contracts';
import type { ApiHttp } from './api-client.ts';

/** Acesso da Criança (ADR-0017): Aparelho vinculado e Padrão de desenho. */
export function accessApi(http: ApiHttp) {
  const child = (childId: string) => `/api/criancas/${encodeURIComponent(childId)}`;
  return {
    /** Vincula o aparelho à Família do Responsável logado. Guarde o token: ele só vem agora. */
    async linkDevice(): Promise<LinkDeviceResponse> {
      return linkDeviceResponseSchema.parse(await (await http.request('POST', '/api/aparelhos')).json());
    },
    async unlinkDevice(): Promise<void> {
      await http.request('DELETE', '/api/aparelhos');
    },
    /** Crianças da Família do aparelho vinculado (exige o cabeçalho do token do aparelho). */
    async deviceChildren(): Promise<DeviceChildrenResponse> {
      return deviceChildrenResponseSchema.parse(await http.getJson('/api/aparelho/criancas'));
    },
    async setChildPattern(childId: string, pattern: readonly number[]): Promise<void> {
      await http.request('PUT', `${child(childId)}/padrao`, { pattern });
    },
    async unlockChildPattern(childId: string): Promise<void> {
      await http.request('POST', `${child(childId)}/padrao/destravar`);
    },
    async setSignInWithoutPattern(childId: string, enabled: boolean): Promise<void> {
      await http.request('PUT', `${child(childId)}/entrar-sem-desenho`, { enabled });
    },
  };
}
