import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { findGuardian, removeGuardian, type Family } from '../../../domain/family/entities/family.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import { loadFamily } from './load-family.ts';
import type { FamilyHistoryRepository } from '../ports/family-history-repository.ts';
import type { FamilyRepository } from '../ports/family-repository.ts';

export interface RemoveGuardianDeps {
  readonly families: FamilyRepository;
  readonly history: FamilyHistoryRepository;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/** Qualquer Responsável remove outro (ou a si mesmo), menos o último. A remoção vai para o histórico. */
export async function removeGuardianUseCase(deps: RemoveGuardianDeps, actor: Actor, guardianId: string): Promise<Family> {
  assertGuardianOfFamily(actor, actor.familyId);
  const family = await loadFamily(deps.families, actor.familyId);
  const author = findGuardian(family, actor.id);
  const removed = findGuardian(family, guardianId);
  const updated = removeGuardian(family, guardianId);
  await deps.families.save(updated);
  await deps.history.append({
    id: deps.ids.next(),
    familyId: family.id,
    occurredAt: deps.clock.now(),
    action: 'guardian.removed',
    actor: { id: actor.id, role: actor.role, name: author.name },
    subject: { id: removed.id, name: removed.name },
  });
  return updated;
}
