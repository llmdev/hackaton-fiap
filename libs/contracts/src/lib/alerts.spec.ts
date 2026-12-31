import { alertCountResponseSchema, alertSchema, alertsResponseSchema, listAlertsQuerySchema } from './alerts.ts';

const open = {
  id: 'a1',
  childId: 'ana',
  childNickname: 'Ana',
  subject: { kind: 'awaiting-confirmation', occurrenceId: 'o1', taskId: 't1' },
  createdAt: '2027-01-10T12:00:00.000Z',
  lastEventAt: '2027-01-10T12:00:00.000Z',
  count: 1,
  resolution: null,
};

describe('schemas da central de Alertas', () => {
  it('CA-002-10: um Alerta aberto e o mesmo resolvido por um Responsável, pela ação', () => {
    const resolved = { ...open, resolution: { by: 'mae', byName: 'Carla', at: '2027-01-10T12:10:00.000Z', via: 'action' } };

    expect(alertsResponseSchema.safeParse({ alerts: [open, resolved] }).success).toBe(true);
    expect(alertSchema.safeParse({ ...resolved, resolution: { ...resolved.resolution, via: 'sozinho' } }).success).toBe(false);
  });

  it('aceita os seis tipos da spec 002 e recusa um tipo desconhecido', () => {
    const subjects = [
      { kind: 'help-requested', helpRequestId: 'h1', occurrenceId: null },
      { kind: 'exchange-requested', exchangeRequestId: 'x1', rewardName: 'Sorvete', seeds: 8 },
      { kind: 'pattern-locked', lockedUntil: '2027-01-10T12:05:00.000Z' },
      { kind: 'new-message', lastMessageId: 'm1' },
      { kind: 'time-up', occurrenceId: 'o1', taskId: 't1', limitMinutes: 60 },
    ];

    for (const subject of subjects) expect(alertSchema.safeParse({ ...open, subject }).success).toBe(true);
    expect(alertSchema.safeParse({ ...open, subject: { kind: 'sos' } }).success).toBe(false);
    expect(alertSchema.safeParse({ ...open, count: 0 }).success).toBe(false);
  });

  it('a listagem mostra só os abertos por padrão', () => {
    expect(listAlertsQuerySchema.parse({})).toEqual({ status: 'open' });
    expect(listAlertsQuerySchema.parse({ status: 'all' })).toEqual({ status: 'all' });
    expect(listAlertsQuerySchema.safeParse({ status: 'resolved' }).success).toBe(false);
  });

  it('o selo é a contagem de abertos, nunca negativa', () => {
    expect(alertCountResponseSchema.safeParse({ open: 3 }).success).toBe(true);
    expect(alertCountResponseSchema.safeParse({ open: -1 }).success).toBe(false);
  });
});
