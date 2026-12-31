import { alertSubjectKey } from '../entities/alert.ts';
import { subjectKeyResolvedBy } from './alert-resolution.ts';

const at = new Date('2027-01-10T09:00:00-03:00');

describe('Resolução automática de Alertas', () => {
  it('CA-002-10: confirmar ou pedir revisão de uma Ocorrência resolve o Alerta "aguardando confirmação" dela', () => {
    expect(subjectKeyResolvedBy({ kind: 'occurrence-decided', occurrenceId: 'o1' })).toBe(
      alertSubjectKey('ana', { kind: 'awaiting-confirmation', occurrenceId: 'o1', taskId: 't1' }),
    );
  });

  it('cada ação resolve o Alerta do mesmo assunto', () => {
    expect(subjectKeyResolvedBy({ kind: 'help-resolved', helpRequestId: 'h1' })).toBe(
      alertSubjectKey('ana', { kind: 'help-requested', helpRequestId: 'h1', occurrenceId: 'o1' }),
    );
    expect(subjectKeyResolvedBy({ kind: 'exchange-decided', exchangeRequestId: 'x1' })).toBe(
      alertSubjectKey('ana', { kind: 'exchange-requested', exchangeRequestId: 'x1', rewardName: 'Sorvete', seeds: 8 }),
    );
    expect(subjectKeyResolvedBy({ kind: 'pattern-unlocked', childId: 'ana' })).toBe(
      alertSubjectKey('ana', { kind: 'pattern-locked', lockedUntil: at }),
    );
    expect(subjectKeyResolvedBy({ kind: 'conversation-read', childId: 'ana' })).toBe(
      alertSubjectKey('ana', { kind: 'new-message', lastMessageId: 'm1' }),
    );
  });

  it('a ação é da Criança certa: destravar o login do Beto não resolve o Alerta da Ana', () => {
    expect(subjectKeyResolvedBy({ kind: 'pattern-unlocked', childId: 'beto' })).not.toBe(
      alertSubjectKey('ana', { kind: 'pattern-locked', lockedUntil: at }),
    );
  });
});
