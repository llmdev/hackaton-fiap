import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { reservedSeeds } from '../../../domain/rewards/entities/exchange-request.ts';
import { seedBalance } from '../../../domain/seeds/entities/seed-entry.ts';
import type { ExchangeRequestRepository } from '../../rewards/ports/exchange-request-repository.ts';
import type { SeedLedger } from '../../seeds/ports/seed-ledger.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import { assertCanViewChild } from './child-access.ts';
import { loadSkillsAndAchievements, type SkillsAndAchievements, type SkillsAndAchievementsDeps } from './skill-progress.ts';

export interface ChildProgress extends SkillsAndAchievements {
  /** Saldo do Livro de Sementes, com as reservas. */
  readonly seedBalance: number;
  /** Sementes reservadas em Pedidos de troca que aguardam decisão. */
  readonly reservedSeeds: number;
  /** O que a criança pode pedir agora: o saldo menos as reservas. */
  readonly availableSeeds: number;
}

export interface GetChildProgressDeps extends SkillsAndAchievementsDeps {
  readonly seeds: SeedLedger;
  readonly exchangeRequests: ExchangeRequestRepository;
  readonly children: ChildDirectory;
}

/** O progresso de uma criança: saldo, reservas, Habilidades e Conquistas (obtidas e as que faltam). */
export async function getChildProgressUseCase(
  deps: GetChildProgressDeps,
  command: { readonly actor: Actor; readonly childId: string },
): Promise<ChildProgress> {
  const { actor, childId } = command;
  await assertCanViewChild(deps.children, actor, childId);
  const progress = await loadSkillsAndAchievements(deps, actor.familyId, childId);
  const entries = (await deps.seeds.listByChild(childId)).filter((entry) => entry.familyId === actor.familyId);
  const requests = (await deps.exchangeRequests.listByChild(childId)).filter((request) => request.familyId === actor.familyId);
  const balance = seedBalance(entries);
  const reserved = reservedSeeds(requests);
  return { ...progress, seedBalance: balance, reservedSeeds: reserved, availableSeeds: balance - reserved };
}

/** "Meu progresso" (issue #22): a criança da sessão vê o próprio progresso. Só a criança chama. */
export async function getMyProgressUseCase(deps: GetChildProgressDeps, actor: Actor): Promise<ChildProgress> {
  assertChild(actor);
  return getChildProgressUseCase(deps, { actor, childId: actor.id });
}
