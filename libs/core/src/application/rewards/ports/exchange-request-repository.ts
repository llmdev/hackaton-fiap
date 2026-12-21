import type { ExchangeRequest } from '../../../domain/rewards/entities/exchange-request.ts';

/**
 * Pedidos de troca das crianças. O adaptador grava o Pedido na mesma transação da chave de idempotência
 * (ver `IdempotencyStore`) e, para duas reservas simultâneas não passarem do saldo disponível, serializa as
 * escritas de uma mesma criança junto com o Livro de Sementes (ver `SeedLedger`).
 */
export interface ExchangeRequestRepository {
  save(request: ExchangeRequest): Promise<void>;
  findById(id: string): Promise<ExchangeRequest | null>;
  /** O Pedido que a criança enviou com esta chave de idempotência, se houver. */
  findByRequestKey(childId: string, requestKey: string): Promise<ExchangeRequest | null>;
  listByChild(childId: string): Promise<ExchangeRequest[]>;
}
