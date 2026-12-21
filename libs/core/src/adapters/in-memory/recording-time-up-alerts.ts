import type { TimeUpAlerts } from '../../application/occurrence/ports/time-up-alerts.ts';
import type { TimeUpAlert } from '../../domain/occurrence/entities/occurrence-timing.ts';

/** Guarda os Alertas "tempo esgotado" enviados, para os testes conferirem. */
export class RecordingTimeUpAlerts implements TimeUpAlerts {
  readonly sent: TimeUpAlert[] = [];

  async send(alert: TimeUpAlert): Promise<void> {
    this.sent.push(alert);
  }
}
