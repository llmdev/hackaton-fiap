import type { PatternLockAlert, PatternLockAlerts } from '@rotininha/core';

/**
 * Alerta "login por padrão pausado" no log do servidor, até existir a central de Alertas (#26, ADR-0030).
 * Não escreve o apelido da Criança no log (RNF02): só ids e horário.
 */
export const logPatternLockAlerts: PatternLockAlerts = {
  async send(alert: PatternLockAlert): Promise<void> {
    console.warn(
      `[alerta] login por padrão pausado: família ${alert.familyId}, criança ${alert.childId}, até ${alert.lockedUntil.toISOString()}`,
    );
  },
};
