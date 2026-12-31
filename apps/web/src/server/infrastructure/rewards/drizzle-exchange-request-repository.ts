import type { ExchangeRequest, ExchangeRequestRepository } from '@rotininha/core';
import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { exchangeRequests } from '../db/schema.ts';
import { currentDb } from '../db/transaction.ts';

/**
 * Pedidos de troca no Postgres (ADR-0035). Gravar de novo só muda a decisão, e só na mesma Família. As
 * leituras de reserva rodam dentro da transação que travou a criança (`IdempotencyStore.once`).
 */
export class DrizzleExchangeRequestRepository implements ExchangeRequestRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async save(request: ExchangeRequest): Promise<void> {
    const { status, decidedBy, decidedAt } = request;
    const saved = await currentDb(this.db)
      .insert(exchangeRequests)
      .values(request)
      .onConflictDoUpdate({
        target: exchangeRequests.id,
        set: { status, decidedBy, decidedAt },
        setWhere: eq(exchangeRequests.familyId, request.familyId),
      })
      .returning({ id: exchangeRequests.id });
    if (saved.length === 0) throw new Error(`O pedido de troca ${request.id} não pertence a esta família.`);
  }

  async findById(id: string): Promise<ExchangeRequest | null> {
    const [row] = await currentDb(this.db).select().from(exchangeRequests).where(eq(exchangeRequests.id, id));
    return row ?? null;
  }

  async findByRequestKey(childId: string, requestKey: string): Promise<ExchangeRequest | null> {
    const [row] = await currentDb(this.db)
      .select()
      .from(exchangeRequests)
      .where(and(eq(exchangeRequests.childId, childId), eq(exchangeRequests.requestKey, requestKey)));
    return row ?? null;
  }

  async listByChild(childId: string): Promise<ExchangeRequest[]> {
    return currentDb(this.db)
      .select()
      .from(exchangeRequests)
      .where(eq(exchangeRequests.childId, childId))
      .orderBy(asc(exchangeRequests.requestedAt), asc(exchangeRequests.id));
  }
}
