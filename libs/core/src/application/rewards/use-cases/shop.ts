import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { type ExchangeRequest, reservedSeeds } from '../../../domain/rewards/entities/exchange-request.ts';
import type { Reward } from '../../../domain/rewards/entities/reward.ts';
import { seedBalance } from '../../../domain/seeds/entities/seed-entry.ts';
import type { SeedLedger } from '../../seeds/ports/seed-ledger.ts';
import type { ExchangeRequestRepository } from '../ports/exchange-request-repository.ts';
import type { RewardRepository } from '../ports/reward-repository.ts';
import { sortRewards } from './manage-rewards.ts';

export interface SeedSummary {
  /** Saldo do Livro de Sementes, com as reservas. */
  readonly seedBalance: number;
  /** Sementes reservadas em Pedidos de troca que aguardam decisão. */
  readonly reservedSeeds: number;
  /** O que a criança pode pedir agora: o saldo menos as reservas. */
  readonly availableSeeds: number;
}

/** Saldo, reservas e saldo disponível de uma criança, só com o que é da Família dela. */
export async function seedSummaryOf(
  deps: { readonly seeds: SeedLedger; readonly exchangeRequests: ExchangeRequestRepository },
  familyId: string,
  childId: string,
): Promise<SeedSummary> {
  const entries = (await deps.seeds.listByChild(childId)).filter((entry) => entry.familyId === familyId);
  const requests = (await deps.exchangeRequests.listByChild(childId)).filter((request) => request.familyId === familyId);
  const balance = seedBalance(entries);
  const reserved = reservedSeeds(requests);
  return { seedBalance: balance, reservedSeeds: reserved, availableSeeds: balance - reserved };
}

/** Uma Recompensa na vitrine da criança, com quanto falta para pedir (0 quando já dá). */
export interface ShopReward {
  readonly id: string;
  readonly name: string;
  readonly seeds: number;
  readonly missingSeeds: number;
}

export interface Shop extends SeedSummary {
  /** As Recompensas ativas da Família, do custo menor para o maior. */
  readonly rewards: readonly ShopReward[];
  /** Os Pedidos de troca da criança, do mais recente para o mais antigo. */
  readonly requests: readonly ExchangeRequest[];
}

function shopReward(reward: Reward, available: number): ShopReward {
  const { id, name, seeds } = reward;
  return { id, name, seeds, missingSeeds: Math.max(0, seeds - available) };
}

export interface GetShopDeps {
  readonly rewards: RewardRepository;
  readonly seeds: SeedLedger;
  readonly exchangeRequests: ExchangeRequestRepository;
}

/**
 * A Loja de trocas da criança: o saldo disponível (o saldo menos as reservas), as Recompensas da Família com
 * quanto falta para cada uma e os Pedidos que ela já fez. Só a própria criança abre a loja.
 */
export async function getShopUseCase(deps: GetShopDeps, command: { readonly actor: Actor }): Promise<Shop> {
  const { actor } = command;
  assertChild(actor);
  const summary = await seedSummaryOf(deps, actor.familyId, actor.id);
  const rewards = sortRewards(await deps.rewards.listByFamily(actor.familyId)).map((reward) => shopReward(reward, summary.availableSeeds));
  const requests = (await deps.exchangeRequests.listByChild(actor.id))
    .filter((request) => request.familyId === actor.familyId)
    .sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime());
  return { ...summary, rewards, requests };
}
