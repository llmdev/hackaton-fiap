import type { Reward } from '../../../domain/rewards/entities/reward.ts';

/** As Recompensas da loja de cada Família. */
export interface RewardRepository {
  save(reward: Reward): Promise<void>;
  findById(id: string): Promise<Reward | null>;
}
