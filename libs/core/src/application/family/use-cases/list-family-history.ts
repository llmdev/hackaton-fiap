import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { sortHistory, type FamilyHistoryEntry } from '../../../domain/family/entities/family-history-entry.ts';
import type { FamilyHistoryRepository } from '../ports/family-history-repository.ts';

export interface ListFamilyHistoryDeps {
  readonly history: FamilyHistoryRepository;
}

/** Todo o histórico da Família, inclusive o anterior à entrada de quem consulta. */
export async function listFamilyHistoryUseCase(deps: ListFamilyHistoryDeps, actor: Actor): Promise<FamilyHistoryEntry[]> {
  assertGuardianOfFamily(actor, actor.familyId);
  return sortHistory(await deps.history.listByFamily(actor.familyId));
}
