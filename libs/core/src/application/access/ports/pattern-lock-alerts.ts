/** Alerta "login por padrão pausado" (spec 002, Alertas): vai para todos os Responsáveis da Família. */
export interface PatternLockAlert {
  readonly familyId: string;
  readonly childId: string;
  readonly childNickname: string;
  readonly lockedUntil: Date;
}

/**
 * Saída do alerta de login pausado. A central de Alertas (guardar, mostrar, sumir quando alguém age)
 * fica fora do core; até ela existir (#26), o adaptador escreve no log (ADR-0028).
 */
export interface PatternLockAlerts {
  send(alert: PatternLockAlert): Promise<void>;
}
