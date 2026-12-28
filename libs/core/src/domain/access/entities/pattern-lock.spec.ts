import {
  LOCK_MINUTES,
  MAX_FAILED_ATTEMPTS,
  UNLOCKED,
  canVerifyAttempt,
  failurePausesLogin,
  isPatternLocked,
  lockEnd,
} from './pattern-lock.ts';

const now = new Date('2027-01-10T12:00:00.000Z');
const minutes = (n: number) => new Date(now.getTime() + n * 60 * 1000);

describe('pausa do login por padrão', () => {
  it('os limites são 5 erros e 5 minutos (ADR-0017)', () => {
    expect(MAX_FAILED_ATTEMPTS).toBe(5);
    expect(LOCK_MINUTES).toBe(5);
  });

  it('só as 5 primeiras tentativas reservadas chegam a ser verificadas', () => {
    for (let attempt = 1; attempt <= MAX_FAILED_ATTEMPTS; attempt++) expect(canVerifyAttempt(attempt)).toBe(true);
    expect(canVerifyAttempt(6)).toBe(false);
    expect(canVerifyAttempt(20)).toBe(false);
  });

  it('até o 4º erro só conta; do 5º em diante, pausa', () => {
    for (let attempt = 1; attempt < MAX_FAILED_ATTEMPTS; attempt++) expect(failurePausesLogin(attempt)).toBe(false);
    expect(failurePausesLogin(5)).toBe(true);
    expect(failurePausesLogin(6)).toBe(true);
  });

  it('a pausa dura 5 minutos, vale até o horário marcado e acaba sozinha', () => {
    expect(lockEnd(now)).toEqual(minutes(5));
    const lock = { failedAttempts: 0, lockedUntil: lockEnd(now) };
    expect(isPatternLocked(lock, now)).toBe(true);
    expect(isPatternLocked(lock, minutes(4.9))).toBe(true);
    expect(isPatternLocked(lock, minutes(5))).toBe(false);
    expect(isPatternLocked(UNLOCKED, now)).toBe(false);
  });
});
