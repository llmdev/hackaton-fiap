import type { LinkedDevice } from '../../../domain/access/entities/linked-device.ts';

/**
 * Aparelhos vinculados. O token do aparelho entra só para gravar e para buscar: o adaptador guarda
 * apenas o hash dele (ADR-0028), então um vazamento do banco não dá acesso a nenhum aparelho.
 */
export interface DeviceRepository {
  /** Grava o aparelho; `token` só vem na criação. */
  save(device: LinkedDevice, token?: string): Promise<void>;
  /** Aparelho dono do token, vinculado ou não; nulo se o token não existe. */
  findByToken(token: string): Promise<LinkedDevice | null>;
}
