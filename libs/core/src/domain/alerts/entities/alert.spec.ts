import { type Alert, alertSubjectKey, countOpenAlerts, raiseAlert, resolveAlert, sortAlerts } from './alert.ts';

const at = new Date('2027-01-10T09:00:00-03:00');
const later = new Date('2027-01-10T09:30:00-03:00');
const muchLater = new Date('2027-01-10T11:00:00-03:00');

function awaiting(id = 'a1', occurrenceId = 'o1'): Alert {
  return raiseAlert(null, { id, familyId: 'f1', childId: 'ana', subject: { kind: 'awaiting-confirmation', occurrenceId, taskId: 't1' }, at });
}

describe('Alerta', () => {
  it('abre um Alerta da Família, sem resolução, com a chave do assunto', () => {
    const alert = awaiting();

    expect(alert).toMatchObject({
      id: 'a1',
      familyId: 'f1',
      childId: 'ana',
      subjectKey: 'awaiting-confirmation:o1',
      createdAt: at,
      lastEventAt: at,
      count: 1,
      resolution: null,
    });
  });

  it('ajuda, confirmação, troca e tempo esgotado são do registro; login pausado e mensagem nova, da Criança', () => {
    expect(alertSubjectKey('ana', { kind: 'help-requested', helpRequestId: 'h1', occurrenceId: null })).toBe('help-requested:h1');
    expect(alertSubjectKey('ana', { kind: 'exchange-requested', exchangeRequestId: 'x1', rewardName: 'Sorvete', seeds: 8 })).toBe(
      'exchange-requested:x1',
    );
    expect(alertSubjectKey('ana', { kind: 'time-up', occurrenceId: 'o1', taskId: 't1', limitMinutes: 60 })).toBe('time-up:o1');
    expect(alertSubjectKey('ana', { kind: 'pattern-locked', lockedUntil: at })).toBe('pattern-locked:ana');
    expect(alertSubjectKey('ana', { kind: 'new-message', lastMessageId: 'm1' })).toBe('new-message:ana');
  });

  it('o mesmo assunto com um Alerta aberto não duplica: atualiza o assunto, a data e a contagem', () => {
    const first = raiseAlert(null, { id: 'a1', familyId: 'f1', childId: 'ana', subject: { kind: 'new-message', lastMessageId: 'm1' }, at });

    const again = raiseAlert(first, { id: 'a2', familyId: 'f1', childId: 'ana', subject: { kind: 'new-message', lastMessageId: 'm2' }, at: later });

    expect(again).toMatchObject({ id: 'a1', createdAt: at, lastEventAt: later, count: 2, subject: { lastMessageId: 'm2' } });
  });

  it('não atualiza um Alerta resolvido nem de outro assunto', () => {
    const resolved = resolveAlert(awaiting(), { by: 'mae', at: later, via: 'action' });
    const input = { id: 'a2', familyId: 'f1', childId: 'ana', subject: { kind: 'awaiting-confirmation', occurrenceId: 'o1', taskId: 't1' }, at } as const;

    expect(() => raiseAlert(resolved, input)).toThrow(expect.objectContaining({ code: 'alert.already-resolved' }));
    expect(() => raiseAlert(awaiting('a1', 'o2'), input)).toThrow(expect.objectContaining({ code: 'alert.subject-mismatch' }));
    expect(() => raiseAlert(awaiting(), { ...input, familyId: 'f2' })).toThrow(expect.objectContaining({ code: 'alert.subject-mismatch' }));
  });

  it('resolve para todos guardando quem e quando; vale a primeira resolução', () => {
    const resolved = resolveAlert(awaiting(), { by: 'mae', at: later, via: 'action' });

    const again = resolveAlert(resolved, { by: 'pai', at: muchLater, via: 'manual' });

    expect(resolved.resolution).toEqual({ by: 'mae', at: later, via: 'action' });
    expect(again).toBe(resolved);
  });

  it('o selo conta só os abertos', () => {
    const resolved = resolveAlert(awaiting('a2', 'o2'), { by: 'mae', at: later, via: 'action' });

    expect(countOpenAlerts([awaiting('a1'), resolved, awaiting('a3', 'o3')])).toBe(2);
    expect(countOpenAlerts([])).toBe(0);
  });

  it('a central mostra os abertos primeiro e, em cada grupo, o fato mais recente primeiro', () => {
    const old = awaiting('a1', 'o1');
    const recent = raiseAlert(null, { id: 'a2', familyId: 'f1', childId: 'ana', subject: { kind: 'new-message', lastMessageId: 'm1' }, at: later });
    const sameTime = awaiting('a0', 'o0');
    const resolved = resolveAlert(
      raiseAlert(null, { id: 'a3', familyId: 'f1', childId: 'ana', subject: { kind: 'pattern-locked', lockedUntil: muchLater }, at: muchLater }),
      { by: 'mae', at: muchLater, via: 'manual' },
    );

    expect(sortAlerts([resolved, old, recent, sameTime]).map((alert) => alert.id)).toEqual(['a2', 'a0', 'a1', 'a3']);
  });
});
