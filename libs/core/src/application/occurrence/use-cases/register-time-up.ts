import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import type { Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import { registerTimeUp } from '../../../domain/occurrence/entities/occurrence-timing.ts';
import { toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import type { TimeUpAlerts } from '../ports/time-up-alerts.ts';
import { type FindOrOpenDeps, findFamilyOccurrence, findOrOpenOccurrence } from './find-occurrence.ts';

export interface RegisterTimeUpCommand {
  readonly actor: Actor;
  readonly taskId: string;
}

export interface RegisterTimeUpDeps extends FindOrOpenDeps {
  readonly clock: Clock;
  readonly idempotency: IdempotencyStore;
  readonly alerts: TimeUpAlerts;
}

/**
 * Tempo máximo esgotado: o app da criança avisa quando a contagem acaba. O core confere pelo relógio do
 * servidor que o limite passou, registra no histórico e manda o Alerta "tempo esgotado" aos Responsáveis
 * uma única vez. Não mexe em estado nem em saldo.
 */
export async function registerTimeUpUseCase(deps: RegisterTimeUpDeps, command: RegisterTimeUpCommand): Promise<Occurrence> {
  const { actor, taskId } = command;
  assertChild(actor);
  const now = deps.clock.now();
  const opened = await findOrOpenOccurrence(deps, { familyId: actor.familyId, childId: actor.id, taskId, date: toSaoPauloDate(now) });
  await deps.idempotency.once(`occurrence.time-up:${opened.id}`, async () => {
    const current = await findFamilyOccurrence(deps.occurrences, actor.familyId, opened.id);
    const { occurrence, alert } = registerTimeUp(current, now);
    if (!alert) return;
    await deps.occurrences.save(occurrence);
    await deps.alerts.send(alert);
  }, { familyId: actor.familyId, childId: actor.id });
  return findFamilyOccurrence(deps.occurrences, actor.familyId, opened.id);
}
