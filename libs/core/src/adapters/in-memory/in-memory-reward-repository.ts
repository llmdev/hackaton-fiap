import type { RewardRepository } from '../../application/rewards/ports/reward-repository.ts';
import type { Reward } from '../../domain/rewards/entities/reward.ts';

/** Recompensas em memória. */
export class InMemoryRewardRepository implements RewardRepository {
  readonly rewards: Reward[] = [];

  async save(reward: Reward): Promise<void> {
    const index = this.rewards.findIndex((existing) => existing.id === reward.id);
    if (index === -1) this.rewards.push(reward);
    else this.rewards[index] = reward;
  }

  async findById(id: string): Promise<Reward | null> {
    return this.rewards.find((reward) => reward.id === id) ?? null;
  }
}
