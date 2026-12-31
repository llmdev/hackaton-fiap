import type { SeedEntry, SeedLedger } from '@rotininha/core';
import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { seedEntries, type StoredSeedDetails } from '../db/schema.ts';
import { currentDb, inTransaction } from '../db/transaction.ts';

type SeedRow = typeof seedEntries.$inferSelect;

/**
 * Livro de Sementes no Postgres (ADR-0032). As escritas de uma mesma Criança são serializadas com
 * `SELECT … FOR NO KEY UPDATE` na linha dela em children (`inTransaction` com a criança no escopo, ADR-0035), como
 * a porta pede, e conferem a Família pela mesma linha: uma linha de outra Família nunca entra no livro desta
 * Criança. Dentro de outra transação (o `once` de um caso de uso), entra nela em vez de abrir uma segunda,
 * e a criança já travada não é travada de novo. `add` é idempotente pelo id.
 */
export class DrizzleSeedLedger implements SeedLedger {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async add(entry: SeedEntry): Promise<void> {
    await inTransaction(
      this.db,
      async (tx) => {
        await tx
          .insert(seedEntries)
          .values(toRow(entry))
          .onConflictDoNothing({ target: seedEntries.id });
      },
      scopeOf(entry),
    );
  }

  async save(entry: SeedEntry): Promise<void> {
    await inTransaction(
      this.db,
      async (tx) => {
        const row = toRow(entry);
        const saved = await tx
          .insert(seedEntries)
          .values(row)
          .onConflictDoUpdate({
            target: seedEntries.id,
            set: { details: row.details },
            setWhere: and(
              eq(seedEntries.familyId, entry.familyId),
              eq(seedEntries.childId, entry.childId),
            ),
          })
          .returning({ id: seedEntries.id });
        if (saved.length === 0)
          throw new Error(
            `A linha ${entry.id} do Livro de Sementes é de outra criança.`,
          );
      },
      scopeOf(entry),
    );
  }

  async listByChild(childId: string): Promise<SeedEntry[]> {
    const rows = await currentDb(this.db)
      .select()
      .from(seedEntries)
      .where(eq(seedEntries.childId, childId))
      .orderBy(asc(seedEntries.at), asc(seedEntries.id));
    return rows.map(toEntry);
  }
}

/** Trava a criança da linha e confere que ela é da Família da linha (`child.not-in-family`). */
function scopeOf(entry: SeedEntry) {
  return { childId: entry.childId, familyId: entry.familyId };
}

function details(entry: SeedEntry): StoredSeedDetails {
  switch (entry.kind) {
    case 'occurrence':
      return {
        kind: 'occurrence',
        occurrenceId: entry.occurrenceId,
        skill: entry.skill,
      };
    case 'adjustment':
      return {
        kind: 'adjustment',
        direction: entry.direction,
        reason: entry.reason,
        by: entry.by,
      };
    case 'gift':
      return {
        kind: 'gift',
        reason: entry.reason,
        by: entry.by,
        seenAt: entry.seenAt?.toISOString() ?? null,
      };
    case 'exchange':
      return {
        kind: 'exchange',
        exchangeRequestId: entry.exchangeRequestId,
        rewardName: entry.rewardName,
        by: entry.by,
      };
  }
}

function toRow(entry: SeedEntry): typeof seedEntries.$inferInsert {
  const { id, familyId, childId, kind, seeds, at } = entry;
  return { id, familyId, childId, kind, seeds, at, details: details(entry) };
}

function toEntry({
  id,
  familyId,
  childId,
  seeds,
  at,
  details: stored,
}: SeedRow): SeedEntry {
  const base = { id, familyId, childId, seeds, at };
  switch (stored.kind) {
    case 'occurrence':
      return {
        ...base,
        kind: 'occurrence',
        occurrenceId: stored.occurrenceId,
        skill: stored.skill,
      };
    case 'adjustment':
      return {
        ...base,
        kind: 'adjustment',
        direction: stored.direction,
        reason: stored.reason,
        by: stored.by,
      };
    case 'gift':
      return {
        ...base,
        kind: 'gift',
        reason: stored.reason,
        by: stored.by,
        seenAt: stored.seenAt ? new Date(stored.seenAt) : null,
      };
    case 'exchange':
      return {
        ...base,
        kind: 'exchange',
        exchangeRequestId: stored.exchangeRequestId,
        rewardName: stored.rewardName,
        by: stored.by,
      };
  }
}
