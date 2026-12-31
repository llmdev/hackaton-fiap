import type { CalendarDate, Skill, SkillDay, SkillDayRepository } from '@rotininha/core';
import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { skillDays } from '../db/schema.ts';
import { currentDb } from '../db/transaction.ts';

/** Pontos de domínio por dia no Postgres (ADR-0035). Gravar de novo o mesmo dia só vale na mesma Família. */
export class DrizzleSkillDayRepository implements SkillDayRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async find(childId: string, skill: Skill, date: CalendarDate): Promise<SkillDay | null> {
    const [row] = await currentDb(this.db)
      .select()
      .from(skillDays)
      .where(and(eq(skillDays.childId, childId), eq(skillDays.skill, skill), eq(skillDays.date, date)));
    return row ?? null;
  }

  async save(day: SkillDay): Promise<void> {
    const saved = await currentDb(this.db)
      .insert(skillDays)
      .values(day)
      .onConflictDoUpdate({
        target: [skillDays.childId, skillDays.skill, skillDays.date],
        set: { points: day.points },
        setWhere: eq(skillDays.familyId, day.familyId),
      })
      .returning({ childId: skillDays.childId });
    if (saved.length === 0) throw new Error(`O dia de domínio de ${day.childId} não pertence a esta família.`);
  }

  async listByChild(childId: string): Promise<SkillDay[]> {
    return currentDb(this.db).select().from(skillDays).where(eq(skillDays.childId, childId)).orderBy(asc(skillDays.date), asc(skillDays.skill));
  }
}
