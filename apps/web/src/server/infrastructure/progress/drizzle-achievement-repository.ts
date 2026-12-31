import { type Achievement, type AchievementRepository, achievementKey } from '@rotininha/core';
import { asc, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { achievements } from '../db/schema.ts';
import { currentDb } from '../db/transaction.ts';

/** Conquistas no Postgres (ADR-0035): uma por criança e chave; ganhar de novo não muda a data. */
export class DrizzleAchievementRepository implements AchievementRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async add(achievement: Achievement): Promise<void> {
    const { familyId, childId, badge, earnedAt } = achievement;
    await currentDb(this.db)
      .insert(achievements)
      .values({ familyId, childId, badge, earnedAt, key: achievementKey(badge) })
      .onConflictDoNothing({ target: [achievements.childId, achievements.key] });
  }

  async listByChild(childId: string): Promise<Achievement[]> {
    const rows = await currentDb(this.db)
      .select()
      .from(achievements)
      .where(eq(achievements.childId, childId))
      .orderBy(asc(achievements.earnedAt), asc(achievements.key));
    return rows.map(({ familyId, childId: owner, badge, earnedAt }) => ({ familyId, childId: owner, badge, earnedAt }));
  }
}
