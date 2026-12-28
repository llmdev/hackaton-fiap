import type { IdempotencyOwner, IdempotencyStore } from '@rotininha/core';
import type { Database } from '../db/client.ts';
import { idempotencyKeys } from '../db/schema.ts';
import { inTransaction, lockChild } from '../db/transaction.ts';

/**
 * Idempotência no Postgres (ADR-0016, ADR-0035). A chave e as escritas da ação ficam na mesma transação:
 *
 * 1. `INSERT … ON CONFLICT DO NOTHING RETURNING`. Uma chamada simultânea com a mesma chave espera no
 *    índice único até a primeira terminar; se ela gravou, esta não insere nada e devolve `false`; se ela
 *    falhou, a chave sumiu no rollback e esta roda.
 * 2. Trava a criança do dono (`lockChild`), para leituras de saldo dentro da ação valerem até o commit.
 * 3. Roda a ação: os repositórios gravam pela mesma transação (`currentDb`).
 */
export class DrizzleIdempotencyStore implements IdempotencyStore {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async once(key: string, action: () => Promise<void>, owner?: IdempotencyOwner): Promise<boolean> {
    if (!owner) throw new Error(`A chave de idempotência ${key} precisa da Família dona (ADR-0035).`);
    return inTransaction(this.db, async (tx) => {
      const inserted = await tx
        .insert(idempotencyKeys)
        .values({ key, familyId: owner.familyId, childId: owner.childId ?? null })
        .onConflictDoNothing({ target: idempotencyKeys.key })
        .returning({ key: idempotencyKeys.key });
      if (inserted.length === 0) return false;
      if (owner.childId !== undefined) await lockChild(this.db, owner.childId, owner.familyId);
      await action();
      return true;
    });
  }
}
