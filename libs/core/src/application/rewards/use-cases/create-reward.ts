import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertCanManage } from '../../../domain/access/rules/permissions.ts';
import { createReward, type Reward } from '../../../domain/rewards/entities/reward.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { RewardRepository } from '../ports/reward-repository.ts';

export interface CreateRewardCommand {
  readonly actor: Actor;
  readonly name: string;
  readonly seeds: number;
}

export interface CreateRewardDeps {
  readonly rewards: RewardRepository;
  readonly ids: IdGenerator;
}

/** Um Responsável cadastra uma Recompensa na loja da Família, com nome e custo em Sementes. */
export async function createRewardUseCase(deps: CreateRewardDeps, command: CreateRewardCommand): Promise<Reward> {
  const { actor, name, seeds } = command;
  assertCanManage(actor, 'reward', actor.familyId);
  const reward = createReward({ id: deps.ids.next(), familyId: actor.familyId, name, seeds });
  await deps.rewards.save(reward);
  return reward;
}
