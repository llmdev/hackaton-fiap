import type { FamilyHistoryEntry, FamilyHistoryRepository } from '@rotininha/core';
import { asc, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { familyHistory } from '../db/schema.ts';

/** Histórico da Família no Postgres, sempre filtrado pelo family_id e na ordem de gravação. */
export class DrizzleFamilyHistoryRepository implements FamilyHistoryRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async append(entry: FamilyHistoryEntry): Promise<void> {
    await this.db.insert(familyHistory).values({
      id: entry.id,
      familyId: entry.familyId,
      occurredAt: entry.occurredAt,
      action: entry.action,
      actorId: entry.actor.id,
      actorRole: entry.actor.role,
      actorName: entry.actor.name,
      subjectId: entry.subject?.id ?? null,
      subjectName: entry.subject?.name ?? null,
    });
  }

  async listByFamily(familyId: string): Promise<FamilyHistoryEntry[]> {
    const rows = await this.db
      .select()
      .from(familyHistory)
      .where(eq(familyHistory.familyId, familyId))
      .orderBy(asc(familyHistory.position));
    return rows.map((row) => ({
      id: row.id,
      familyId: row.familyId,
      occurredAt: row.occurredAt,
      action: row.action,
      actor: { id: row.actorId, role: row.actorRole, name: row.actorName },
      subject: row.subjectId === null ? null : { id: row.subjectId, name: row.subjectName ?? '' },
    }));
  }
}
