import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { type Alert, resolveAlert } from '../../../domain/alerts/entities/alert.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import type { AlertRepository } from '../ports/alert-repository.ts';

export interface DismissAlertCommand {
  readonly actor: Actor;
  readonly alertId: string;
}

export interface DismissAlertDeps {
  readonly alerts: AlertRepository;
  readonly clock: Clock;
}

/**
 * Um Responsável dispensa um Alerta na central: ele some para todos. É o caminho do "tempo esgotado",
 * que não tem ação correspondente. Dispensar um já resolvido não muda quem resolveu.
 */
export async function dismissAlertUseCase(deps: DismissAlertDeps, command: DismissAlertCommand): Promise<Alert> {
  const { actor, alertId } = command;
  assertGuardianOfFamily(actor, actor.familyId);
  const alert = await deps.alerts.findById(actor.familyId, alertId);
  if (!alert) throw new DomainError('alert.not-found', 'Alerta não encontrado.');
  const resolved = resolveAlert(alert, { by: actor.id, at: deps.clock.now(), via: 'manual' });
  if (resolved !== alert) await deps.alerts.save(resolved);
  return resolved;
}
