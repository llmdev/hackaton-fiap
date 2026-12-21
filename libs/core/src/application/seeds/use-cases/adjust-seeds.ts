import type { Actor } from '../../../domain/access/entities/actor.ts';
import { availableSeeds } from '../../../domain/rewards/entities/exchange-request.ts';
import { type AdjustmentSeedEntry, createAdjustment } from '../../../domain/seeds/entities/seed-entry.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ExchangeRequestRepository } from '../../rewards/ports/exchange-request-repository.ts';
import { assertGuardianOfChild } from '../../progress/use-cases/child-access.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { SeedLedger } from '../ports/seed-ledger.ts';

export interface AdjustSeedsCommand {
  readonly actor: Actor;
  readonly childId: string;
  readonly direction: 'credit' | 'debit';
  readonly seeds: number;
  readonly reason: string;
}

export interface AdjustSeedsDeps {
  readonly seeds: SeedLedger;
  readonly exchangeRequests: ExchangeRequestRepository;
  readonly children: ChildDirectory;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/**
 * Ajuste de sementes: um Responsável corrige um engano com um crédito ou débito, sempre com motivo, e o
 * livro guarda autor e data. Nunca é punição: um débito maior que o saldo disponível (sem as sementes
 * reservadas em Pedidos de troca) é recusado.
 */
export async function adjustSeedsUseCase(deps: AdjustSeedsDeps, command: AdjustSeedsCommand): Promise<AdjustmentSeedEntry> {
  const { actor, childId, direction, seeds, reason } = command;
  await assertGuardianOfChild(deps.children, actor, childId);
  const entries = (await deps.seeds.listByChild(childId)).filter((entry) => entry.familyId === actor.familyId);
  const requests = (await deps.exchangeRequests.listByChild(childId)).filter((request) => request.familyId === actor.familyId);
  const balance = availableSeeds(entries, requests);
  const entry = createAdjustment(
    { id: deps.ids.next(), familyId: actor.familyId, childId, direction, seeds, reason, by: actor.id, at: deps.clock.now() },
    balance,
  );
  await deps.seeds.add(entry);
  return entry;
}
