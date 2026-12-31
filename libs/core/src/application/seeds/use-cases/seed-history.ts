import type { Actor } from '../../../domain/access/entities/actor.ts';
import type { SeedEntry } from '../../../domain/seeds/entities/seed-entry.ts';
import { assertCanViewChild } from '../../progress/use-cases/child-access.ts';
import type { ExchangeRequestRepository } from '../../rewards/ports/exchange-request-repository.ts';
import { type SeedSummary, seedSummaryOf } from '../../rewards/use-cases/shop.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { SeedLedger } from '../ports/seed-ledger.ts';

export interface SeedHistory extends SeedSummary {
  readonly childId: string;
  /** As linhas do Livro de Sementes, da mais recente para a mais antiga. */
  readonly entries: readonly SeedEntry[];
}

export interface SeedHistoryDeps {
  readonly seeds: SeedLedger;
  readonly exchangeRequests: ExchangeRequestRepository;
  readonly children: ChildDirectory;
}

/**
 * O extrato de sementes de uma criança: saldo, reservas, saldo disponível e cada crédito, Ajuste, Brinde e
 * troca com autor e data. Um Responsável da Família ou a própria criança pode ver.
 */
export async function listSeedHistoryUseCase(
  deps: SeedHistoryDeps,
  command: { readonly actor: Actor; readonly childId: string },
): Promise<SeedHistory> {
  const { actor, childId } = command;
  await assertCanViewChild(deps.children, actor, childId);
  const summary = await seedSummaryOf(deps, actor.familyId, childId);
  const entries = (await deps.seeds.listByChild(childId))
    .filter((entry) => entry.familyId === actor.familyId)
    .sort((a, b) => b.at.getTime() - a.at.getTime());
  return { childId, ...summary, entries };
}
