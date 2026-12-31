import type { RewardRepository } from '../../application/rewards/ports/reward-repository.ts';
import { archiveReward, isActiveReward, type Reward } from '../../domain/rewards/entities/reward.ts';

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

  async listByFamily(familyId: string): Promise<Reward[]> {
    return this.rewards.filter((reward) => reward.familyId === familyId && isActiveReward(reward));
  }

  async archive(id: string, at: Date): Promise<void> {
    const reward = await this.findById(id);
    if (reward) await this.save(archiveReward(reward, at));
  }
}
