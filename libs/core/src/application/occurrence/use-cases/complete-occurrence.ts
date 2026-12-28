import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { completeOccurrence, type Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import { toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import { type RewardOccurrenceDeps, rewardOccurrence, skillLevelOf } from '../../progress/use-cases/reward-occurrence.ts';
import { type FindOrOpenDeps, findFamilyOccurrence, findOrOpenOccurrence } from './find-occurrence.ts';

export interface CompleteOccurrenceCommand {
  readonly actor: Actor;
  readonly taskId: string;
}

export interface CompleteOccurrenceDeps extends FindOrOpenDeps, RewardOccurrenceDeps {
  readonly clock: Clock;
  readonly idempotency: IdempotencyStore;
}

/**
 * "Terminei": a criança conclui a Ocorrência de hoje. A forma de confirmação, com o nível atual da criança
 * na Habilidade, decide entre Concluída (credita as sementes) e Aguardando confirmação.
 * Concluir depois do horário rende o mesmo valor. Toques repetidos ou simultâneos creditam uma vez.
 */
export async function completeOccurrenceUseCase(deps: CompleteOccurrenceDeps, command: CompleteOccurrenceCommand): Promise<Occurrence> {
  const { actor, taskId } = command;
  assertChild(actor);
  const now = deps.clock.now();
  const opened = await findOrOpenOccurrence(deps, { familyId: actor.familyId, childId: actor.id, taskId, date: toSaoPauloDate(now) });
  await deps.idempotency.once(`occurrence.complete:${opened.id}:${opened.attempt}`, async () => {
    const current = await findFamilyOccurrence(deps.occurrences, actor.familyId, opened.id);
    const childLevel = await skillLevelOf(deps.skillDays, current.childId, current.skill);
    const { occurrence, credit } = completeOccurrence(current, { by: actor, at: now, childLevel });
    if (occurrence === current) return;
    await deps.occurrences.save(occurrence);
    if (credit) await rewardOccurrence(deps, occurrence, credit);
  }, { familyId: actor.familyId, childId: actor.id });
  return findFamilyOccurrence(deps.occurrences, actor.familyId, opened.id);
}
