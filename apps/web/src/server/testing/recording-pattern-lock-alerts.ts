// Só usado em testes: guarda os alertas de login pausado para conferir.
import type { PatternLockAlert, PatternLockAlerts } from '@rotininha/core';

export class RecordingPatternLockAlertsForTests implements PatternLockAlerts {
  readonly sent: PatternLockAlert[] = [];

  async send(alert: PatternLockAlert): Promise<void> {
    this.sent.push(alert);
  }
}
