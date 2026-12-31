import type {
  CalendarDate,
  Occurrence,
  OccurrenceEvent,
  OccurrenceRepository,
} from '@rotininha/core';
import { and, asc, eq, gte, lte } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { occurrences, type StoredOccurrenceEvent } from '../db/schema.ts';

type OccurrenceRow = typeof occurrences.$inferSelect;

/**
 * Ocorrências no Postgres (ADR-0029). Abrir é idempotente (o id é `taskId@data`) e gravar de novo só
 * muda o estado da Ocorrência da mesma Família; o histórico vai em jsonb, com o instante em texto ISO.
 */
export class DrizzleOccurrenceRepository implements OccurrenceRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async create(occurrence: Occurrence): Promise<void> {
    await this.db
      .insert(occurrences)
      .values(toRow(occurrence))
      .onConflictDoNothing({ target: occurrences.id });
  }

  async save(occurrence: Occurrence): Promise<void> {
    const row = toRow(occurrence);
    const { status, attempt, reviewComment, seedsCredited, history } = row;
    const saved = await this.db
      .insert(occurrences)
      .values(row)
      .onConflictDoUpdate({
        target: occurrences.id,
        set: { status, attempt, reviewComment, seedsCredited, history },
        setWhere: eq(occurrences.familyId, occurrence.familyId),
      })
      .returning({ id: occurrences.id });
    if (saved.length === 0)
      throw new Error(
        `A ocorrência ${occurrence.id} não pertence a esta família.`,
      );
  }

  async findById(id: string): Promise<Occurrence | null> {
    const [row] = await this.db
      .select()
      .from(occurrences)
      .where(eq(occurrences.id, id));
    return row ? toOccurrence(row) : null;
  }

  async listByChild(
    childId: string,
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<Occurrence[]> {
    const rows = await this.db
      .select()
      .from(occurrences)
      .where(
        and(
          eq(occurrences.childId, childId),
          gte(occurrences.date, from),
          lte(occurrences.date, to),
        ),
      )
      .orderBy(asc(occurrences.date), asc(occurrences.id));
    return rows.map(toOccurrence);
  }

  async listAwaitingConfirmation(familyId: string): Promise<Occurrence[]> {
    const rows = await this.db
      .select()
      .from(occurrences)
      .where(
        and(
          eq(occurrences.familyId, familyId),
          eq(occurrences.status, 'awaiting-confirmation'),
        ),
      )
      .orderBy(asc(occurrences.date), asc(occurrences.id));
    return rows.map(toOccurrence);
  }
}

function toRow(occurrence: Occurrence): typeof occurrences.$inferInsert {
  return { ...occurrence, history: occurrence.history.map(toStoredEvent) };
}

function toStoredEvent({
  kind,
  at,
  by,
  comment,
}: OccurrenceEvent): StoredOccurrenceEvent {
  return {
    kind,
    at: at.toISOString(),
    by,
    ...(comment === undefined ? {} : { comment }),
  };
}

function toOccurrence(row: OccurrenceRow): Occurrence {
  return { ...row, history: row.history.map(toEvent) };
}

function toEvent({
  kind,
  at,
  by,
  comment,
}: StoredOccurrenceEvent): OccurrenceEvent {
  return {
    kind,
    at: new Date(at),
    by,
    ...(comment === undefined ? {} : { comment }),
  };
}
