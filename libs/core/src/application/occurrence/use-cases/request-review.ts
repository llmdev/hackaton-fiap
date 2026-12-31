import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { type Occurrence, requestReview } from '../../../domain/occurrence/entities/occurrence.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';
import { decisionKey } from './decision-key.ts';
import { findFamilyOccurrence } from './find-occurrence.ts';

export interface RequestReviewCommand {
  readonly actor: Actor;
  readonly occurrenceId: string;
  readonly comment: string;
}

export interface RequestReviewDeps {
  readonly occurrences: OccurrenceRepository;
  readonly clock: Clock;
  readonly idempotency: IdempotencyStore;
}

/** Um Responsável pede revisão com comentário: a Ocorrência volta para Pendente, sem crédito nem perda de sementes. */
export async function requestReviewUseCase(deps: RequestReviewDeps, command: RequestReviewCommand): Promise<Occurrence> {
  const { actor, occurrenceId, comment } = command;
  const read = await findFamilyOccurrence(deps.occurrences, actor.familyId, occurrenceId);
  assertGuardianOfFamily(actor, read.familyId);
  await deps.idempotency.once(decisionKey(read), async () => {
    const current = await findFamilyOccurrence(deps.occurrences, actor.familyId, occurrenceId);
    await deps.occurrences.save(requestReview(current, actor, comment, deps.clock.now()));
  }, { familyId: read.familyId, childId: read.childId });
  return findFamilyOccurrence(deps.occurrences, actor.familyId, occurrenceId);
}
