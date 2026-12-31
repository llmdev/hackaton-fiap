import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { type Alert, sortAlerts } from '../../../domain/alerts/entities/alert.ts';
import type { AlertRepository, AlertStatusFilter } from '../ports/alert-repository.ts';

export interface ListAlertsCommand {
  readonly actor: Actor;
  /** Padrão: só os abertos. */
  readonly status?: AlertStatusFilter;
}

export interface AlertsDeps {
  readonly alerts: AlertRepository;
}

/** Central de Alertas: só Responsáveis, e todos da Família veem os mesmos, abertos primeiro. */
export async function listAlertsUseCase(deps: AlertsDeps, command: ListAlertsCommand): Promise<Alert[]> {
  const { actor } = command;
  assertGuardianOfFamily(actor, actor.familyId);
  return sortAlerts(await deps.alerts.listByFamily(actor.familyId, command.status ?? 'open'));
}

/** Selo do menu, no web e no mobile: quantos Alertas da Família estão abertos. */
export async function countOpenAlertsUseCase(deps: AlertsDeps, actor: Actor): Promise<number> {
  assertGuardianOfFamily(actor, actor.familyId);
  return deps.alerts.countOpen(actor.familyId);
}
