import type { PatternLockAlerts } from '../../access/ports/pattern-lock-alerts.ts';
import type { TimeUpAlerts } from '../../occurrence/ports/time-up-alerts.ts';
import type { Clock } from '../../ports/clock.ts';
import type { AlertCenter } from '../ports/alert-center.ts';

/** O alerta de login pausado (ADR-0030) passa a ir para a central, no lugar do log. */
export function alertCenterPatternLockAlerts(center: AlertCenter, clock: Clock): PatternLockAlerts {
  return {
    async send(alert) {
      await center.raise({
        familyId: alert.familyId,
        childId: alert.childId,
        subject: { kind: 'pattern-locked', lockedUntil: alert.lockedUntil },
        at: clock.now(),
      });
    },
  };
}

/** O Alerta "tempo esgotado" (CA-001-25) passa a ir para a central. */
export function alertCenterTimeUpAlerts(center: AlertCenter): TimeUpAlerts {
  return {
    async send(alert) {
      await center.raise({
        familyId: alert.familyId,
        childId: alert.childId,
        subject: { kind: 'time-up', occurrenceId: alert.occurrenceId, taskId: alert.taskId, limitMinutes: alert.limitMinutes },
        at: alert.at,
      });
    },
  };
}
