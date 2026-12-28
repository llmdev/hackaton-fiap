import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { confirmOccurrence, type Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';
import { type RewardOccurrenceDeps, rewardOccurrence } from '../../progress/use-cases/reward-occurrence.ts';
import { decisionKey } from './decision-key.ts';
import { findFamilyOccurrence } from './find-occurrence.ts';

export interface ConfirmOccurrenceCommand {
  readonly actor: Actor;
  readonly occurrenceId: string;
}

export interface ConfirmOccurrenceDeps extends RewardOccurrenceDeps {
  readonly occurrences: OccurrenceRepository;
  readonly clock: Clock;
  readonly idempotency: IdempotencyStore;
}

/**
 * Qualquer Responsável da Família confirma uma Ocorrência Aguardando confirmação: ela vira Confirmada
 * e as sementes são creditadas. Duas confirmações simultâneas creditam uma vez e ficam uma vez no histórico.
 */
export async function confirmOccurrenceUseCase(deps: ConfirmOccurrenceDeps, command: ConfirmOccurrenceCommand): Promise<Occurrence> {
  const { actor, occurrenceId } = command;
  const read = await findFamilyOccurrence(deps.occurrences, actor.familyId, occurrenceId);
  assertGuardianOfFamily(actor, read.familyId);
  await deps.idempotency.once(decisionKey(read), async () => {
    const current = await findFamilyOccurrence(deps.occurrences, actor.familyId, occurrenceId);
    const { occurrence, credit } = confirmOccurrence(current, actor, deps.clock.now());
    if (occurrence === current) return;
    await deps.occurrences.save(occurrence);
    if (credit) await rewardOccurrence(deps, occurrence, credit);
  }, { familyId: read.familyId, childId: read.childId });
  return findFamilyOccurrence(deps.occurrences, actor.familyId, occurrenceId);
}
