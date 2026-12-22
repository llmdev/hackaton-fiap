/**
 * Pausa do login por padrão (ADR-0017, regra 6): depois de 5 erros seguidos, o login daquela Criança
 * pausa por 5 minutos. Não há perda de pontos nem outra punição (RN01), e o Responsável pode destravar
 * na hora. Ao pausar, o contador volta a zero: quando a pausa acaba, a Criança tem 5 tentativas de novo.
 */
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 5;

export interface PatternLock {
  /** Erros seguidos desde o último acerto ou a última pausa. */
  readonly failedAttempts: number;
  /** Até quando o login está pausado; nulo quando não está. */
  readonly lockedUntil: Date | null;
}

export const UNLOCKED: PatternLock = { failedAttempts: 0, lockedUntil: null };

export function isPatternLocked(lock: PatternLock, now: Date): boolean {
  return lock.lockedUntil !== null && now.getTime() < lock.lockedUntil.getTime();
}

/**
 * Estado depois de mais um erro, a partir do total de erros já contado (o adaptador soma de forma atômica).
 * `justLocked` só é verdadeiro no erro que completa o limite, para o alerta sair uma vez.
 */
export function lockAfterFailure(failedAttempts: number, now: Date): PatternLock & { readonly justLocked: boolean } {
  if (failedAttempts < MAX_FAILED_ATTEMPTS) return { failedAttempts, lockedUntil: null, justLocked: false };
  return {
    failedAttempts: 0,
    lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60 * 1000),
    justLocked: failedAttempts === MAX_FAILED_ATTEMPTS,
  };
}
