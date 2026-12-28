/**
 * Pausa do login por padrão (ADR-0017, regra 6): depois de 5 erros seguidos, o login daquela Criança
 * pausa por 5 minutos. Não há perda de pontos nem outra punição (RN01), e o Responsável pode destravar
 * na hora. Ao pausar, o contador volta a zero: quando a pausa acaba, a Criança tem 5 tentativas de novo.
 * Cada tentativa é reservada (contada) antes da verificação do desenho; acertar zera o contador.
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
 * A tentativa de número `attempt` (reservada antes de verificar o desenho, ADR-0030) pode ser verificada?
 * Só as 5 primeiras: uma rajada de pedidos ao mesmo tempo não verifica mais que o limite.
 */
export function canVerifyAttempt(attempt: number): boolean {
  return attempt <= MAX_FAILED_ATTEMPTS;
}

/** Errar a tentativa de número `attempt` pausa o login? A partir da 5ª. */
export function failurePausesLogin(attempt: number): boolean {
  return attempt >= MAX_FAILED_ATTEMPTS;
}

/** Horário em que acaba uma pausa que começa agora. */
export function lockEnd(now: Date): Date {
  return new Date(now.getTime() + LOCK_MINUTES * 60 * 1000);
}
