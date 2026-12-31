import { DomainError, type IdempotencyOwner, type IdempotencyStore } from '@rotininha/core';
import type { Database } from '../db/client.ts';
import { idempotencyKeys } from '../db/schema.ts';
import { inIdempotencyKeyTransaction, lockChild } from '../db/transaction.ts';

/**
 * Idempotência no Postgres (ADR-0016, ADR-0035). A chave e as escritas da ação ficam na mesma transação:
 *
 * 1. `INSERT … ON CONFLICT DO NOTHING RETURNING`. Uma chamada simultânea com a mesma chave espera no
 *    índice único até a primeira terminar; se ela gravou, esta não insere nada e devolve `false`; se ela
 *    falhou, a chave sumiu no rollback e esta roda.
 * 2. Trava a criança do dono (`lockChild`), para leituras de saldo dentro da ação valerem até o commit.
 * 3. Roda a ação: os repositórios gravam pela mesma transação (`currentDb`).
 *
 * Não chame `once` dentro de outro `once` nem dentro de `transactional` com escopo: a ordem dos locks
 * (chave → criança) se inverteria e um `once` simultâneo daria deadlock. O helper recusa com erro.
 */
export class DrizzleIdempotencyStore implements IdempotencyStore {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async once(key: string, action: () => Promise<void>, owner: IdempotencyOwner): Promise<boolean> {
    return inIdempotencyKeyTransaction(this.db, key, async (tx) => {
      const inserted = await tx
        .insert(idempotencyKeys)
        .values({ key, familyId: owner.familyId, childId: owner.childId ?? null })
        .onConflictDoNothing({ target: idempotencyKeys.key })
        .returning({ key: idempotencyKeys.key })
        .catch((error: unknown) => {
          // A chave estrangeira (child_id, family_id) recusa criança de outra Família (ADR-0035).
          if (isForeignKeyViolation(error)) throw new DomainError('child.not-in-family', 'Esta criança não faz parte da família.');
          throw error;
        });
      if (inserted.length === 0) return false;
      if (owner.childId !== undefined) await lockChild(this.db, owner.childId, owner.familyId);
      await action();
      return true;
    });
  }
}

/** Erro 23503 do Postgres, direto ou embrulhado pelo Drizzle em `cause`. */
function isForeignKeyViolation(error: unknown): boolean {
  for (let current: unknown = error; typeof current === 'object' && current !== null; ) {
    if ('code' in current && current.code === '23503') return true;
    current = 'cause' in current ? current.cause : undefined;
  }
  return false;
}
