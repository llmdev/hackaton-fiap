import { LOCK_MINUTES, MAX_FAILED_ATTEMPTS, UNLOCKED, isPatternLocked, lockAfterFailure } from './pattern-lock.ts';

const now = new Date('2027-01-10T12:00:00.000Z');
const minutes = (n: number) => new Date(now.getTime() + n * 60 * 1000);

describe('pausa do login por padrão', () => {
  it('os limites são 5 erros e 5 minutos (ADR-0017)', () => {
    expect(MAX_FAILED_ATTEMPTS).toBe(5);
    expect(LOCK_MINUTES).toBe(5);
  });

  it('até o 4º erro só conta, sem pausar', () => {
    for (let attempts = 1; attempts < MAX_FAILED_ATTEMPTS; attempts++) {
      expect(lockAfterFailure(attempts, now)).toEqual({ failedAttempts: attempts, lockedUntil: null, justLocked: false });
    }
  });

  it('o 5º erro pausa por 5 minutos, zera o contador e avisa uma vez', () => {
    expect(lockAfterFailure(5, now)).toEqual({ failedAttempts: 0, lockedUntil: minutes(5), justLocked: true });
    // Dois erros simultâneos podem passar do limite: pausa igual, sem segundo alerta.
    expect(lockAfterFailure(6, now)).toMatchObject({ lockedUntil: minutes(5), justLocked: false });
  });

  it('a pausa vale até o horário marcado e acaba sozinha', () => {
    const lock = { failedAttempts: 0, lockedUntil: minutes(5) };
    expect(isPatternLocked(lock, now)).toBe(true);
    expect(isPatternLocked(lock, minutes(4.9))).toBe(true);
    expect(isPatternLocked(lock, minutes(5))).toBe(false);
    expect(isPatternLocked(UNLOCKED, now)).toBe(false);
  });
});
