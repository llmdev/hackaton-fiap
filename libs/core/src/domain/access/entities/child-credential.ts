import type { PatternLock } from './pattern-lock.ts';

/**
 * Como uma Criança entra num Aparelho vinculado (ADR-0017, ADR-0030): o hash do Padrão de desenho,
 * a pausa por erros e a preferência "Entrar sem desenho". O padrão em si nunca é guardado.
 */
export interface ChildCredential extends PatternLock {
  readonly childId: string;
  readonly familyId: string;
  /** Hash do padrão (scrypt com salt); nulo enquanto o Responsável não cadastrou um. */
  readonly patternHash: string | null;
  /** "Entrar sem desenho": preferência de acessibilidade configurada pelo Responsável. */
  readonly signInWithoutPattern: boolean;
}

export function emptyChildCredential(familyId: string, childId: string): ChildCredential {
  return { childId, familyId, patternHash: null, failedAttempts: 0, lockedUntil: null, signInWithoutPattern: false };
}
