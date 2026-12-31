import { focusBlockSchema, focusSessionResponseSchema, startFocusBlockSchema } from './focus-session.ts';

const running = { id: 'b1', minutes: 10, status: 'running', startedAt: '2026-12-17T15:00:00.000Z', endedAt: null };

describe('schemas da Sessão de foco', () => {
  it('a Sessão traz os 3 tamanhos, os blocos do dia, o bloco em andamento e a hora do servidor', () => {
    const session = { options: [5, 10, 15], doneToday: 2, running, breakMinutes: 5, serverNow: '2026-12-17T15:04:00.000Z' };
    expect(focusSessionResponseSchema.safeParse(session).success).toBe(true);
    expect(focusSessionResponseSchema.safeParse({ ...session, running: null }).success).toBe(true);
    expect(focusSessionResponseSchema.safeParse({ ...session, options: [5, 10] }).success).toBe(false);
    expect(focusSessionResponseSchema.safeParse({ ...session, doneToday: -1 }).success).toBe(false);
  });

  it('CA-001-26: um bloco interrompido é devolvido como tal, com a hora em que parou', () => {
    const interrupted = { ...running, minutes: 15, status: 'interrupted', endedAt: '2026-12-17T15:10:00.000Z' };
    expect(focusBlockSchema.safeParse(interrupted).success).toBe(true);
    expect(focusBlockSchema.safeParse({ ...running, status: 'paused' }).success).toBe(false);
  });

  it('começar um bloco pede um tamanho inteiro e positivo; se vale para a idade, o core decide', () => {
    expect(startFocusBlockSchema.safeParse({ minutes: 25 }).success).toBe(true);
    expect(startFocusBlockSchema.safeParse({ minutes: 0 }).success).toBe(false);
    expect(startFocusBlockSchema.safeParse({ minutes: 7.5 }).success).toBe(false);
    expect(startFocusBlockSchema.safeParse({}).success).toBe(false);
  });
});
