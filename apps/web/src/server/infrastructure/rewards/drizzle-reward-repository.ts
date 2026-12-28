import type { Reward, RewardRepository } from '@rotininha/core';
import { eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { rewards } from '../db/schema.ts';
import { currentDb } from '../db/transaction.ts';

/** Recompensas no Postgres (ADR-0035). O mesmo id em outra Família não sobrescreve nada. */
export class DrizzleRewardRepository implements RewardRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async save(reward: Reward): Promise<void> {
    const { id, familyId, name, seeds } = reward;
    const saved = await currentDb(this.db)
      .insert(rewards)
      .values({ id, familyId, name, seeds })
      .onConflictDoUpdate({ target: rewards.id, set: { name, seeds }, setWhere: eq(rewards.familyId, familyId) })
      .returning({ id: rewards.id });
    if (saved.length === 0) throw new Error(`A recompensa ${id} não pertence a esta família.`);
  }

  async findById(id: string): Promise<Reward | null> {
    const [row] = await currentDb(this.db)
      .select({ id: rewards.id, familyId: rewards.familyId, name: rewards.name, seeds: rewards.seeds })
      .from(rewards)
      .where(eq(rewards.id, id));
    return row ?? null;
  }
}
