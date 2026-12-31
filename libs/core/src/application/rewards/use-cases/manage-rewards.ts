import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertCanManage } from '../../../domain/access/rules/permissions.ts';
import { editReward, isActiveReward, type Reward, type RewardChanges } from '../../../domain/rewards/entities/reward.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import type { RewardRepository } from '../ports/reward-repository.ts';

// Casos de uso das telas de Recompensas do Responsável (o cadastro está em create-reward.ts). A Família vem
// sempre do Actor, e Recompensa de outra Família ou arquivada é tratada como inexistente.

/** Ordem da loja e da lista: do custo menor para o maior, e pelo nome quando o custo empata. */
export function sortRewards(rewards: readonly Reward[]): Reward[] {
  return [...rewards].sort((a, b) => a.seeds - b.seeds || a.name.localeCompare(b.name, 'pt-BR'));
}

/** Busca uma Recompensa ativa da Família; a de outra Família ou arquivada dá `reward.not-found`. */
export async function findFamilyReward(rewards: RewardRepository, familyId: string, rewardId: string): Promise<Reward> {
  const reward = await rewards.findById(rewardId);
  if (!reward || reward.familyId !== familyId || !isActiveReward(reward)) {
    throw new DomainError('reward.not-found', 'Recompensa não encontrada.');
  }
  return reward;
}

/** As Recompensas ativas da Família, para a tela do Responsável. */
export async function listRewardsUseCase(deps: { readonly rewards: RewardRepository }, command: { readonly actor: Actor }): Promise<Reward[]> {
  const { actor } = command;
  assertCanManage(actor, 'reward', actor.familyId);
  return sortRewards(await deps.rewards.listByFamily(actor.familyId));
}

/** Uma Recompensa ativa da Família, para o formulário de edição. */
export async function getRewardUseCase(
  deps: { readonly rewards: RewardRepository },
  command: { readonly actor: Actor; readonly rewardId: string },
): Promise<Reward> {
  const { actor, rewardId } = command;
  assertCanManage(actor, 'reward', actor.familyId);
  return findFamilyReward(deps.rewards, actor.familyId, rewardId);
}

export interface EditRewardCommand {
  readonly actor: Actor;
  readonly rewardId: string;
  readonly changes: RewardChanges;
}

/** Edita nome ou custo. Os Pedidos de troca já feitos guardam o nome e o custo do momento do pedido. */
export async function editRewardUseCase(deps: { readonly rewards: RewardRepository }, command: EditRewardCommand): Promise<Reward> {
  const { actor, rewardId, changes } = command;
  assertCanManage(actor, 'reward', actor.familyId);
  const edited = editReward(await findFamilyReward(deps.rewards, actor.familyId, rewardId), changes);
  await deps.rewards.save(edited);
  return edited;
}

/**
 * Remove a Recompensa da loja: ela é arquivada, não apagada. Pedidos que aguardam continuam valendo com o
 * nome e o custo copiados, e o Responsável ainda pode aprová-los ou recusá-los.
 */
export async function archiveRewardUseCase(
  deps: { readonly rewards: RewardRepository; readonly clock: Clock },
  command: { readonly actor: Actor; readonly rewardId: string },
): Promise<void> {
  const { actor, rewardId } = command;
  assertCanManage(actor, 'reward', actor.familyId);
  await findFamilyReward(deps.rewards, actor.familyId, rewardId);
  await deps.rewards.archive(rewardId, deps.clock.now());
}
