import { alertSubjectKey, raiseAlert, resolveAlert } from '../../../domain/alerts/entities/alert.ts';
import { subjectKeyResolvedBy } from '../../../domain/alerts/rules/alert-resolution.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { AlertCenter } from '../ports/alert-center.ts';
import type { AlertRepository } from '../ports/alert-repository.ts';

export interface AlertCenterDeps {
  readonly alerts: AlertRepository;
  readonly ids: IdGenerator;
}

/** A central de Alertas sobre o repositório: não duplica o aberto e resolve pela ação do Responsável. */
export function createAlertCenter(deps: AlertCenterDeps): AlertCenter {
  return {
    async raise(event) {
      const open = await deps.alerts.findOpenBySubject(event.familyId, alertSubjectKey(event.childId, event.subject));
      const alert = raiseAlert(open, { id: open?.id ?? deps.ids.next(), ...event });
      await deps.alerts.save(alert);
      return alert;
    },

    async resolve(event) {
      const open = await deps.alerts.findOpenBySubject(event.familyId, subjectKeyResolvedBy(event.action));
      if (!open) return null;
      const resolved = resolveAlert(open, { by: event.by, at: event.at, via: 'action' });
      await deps.alerts.save(resolved);
      return resolved;
    },
  };
}
