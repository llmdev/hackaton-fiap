import { InMemoryAlertRepository } from '../../../adapters/in-memory/in-memory-alert-repository.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import type { AlertSubject } from '../../../domain/alerts/entities/alert.ts';
import { createAlertCenter } from './alert-center.ts';
import { countOpenAlertsUseCase, listAlertsUseCase } from './list-alerts.ts';

const at = new Date('2027-01-10T09:00:00-03:00');
const later = new Date('2027-01-10T09:20:00-03:00');
const mae: Actor = { role: 'responsavel', id: 'mae', familyId: 'f1' };
const pai: Actor = { role: 'responsavel', id: 'pai', familyId: 'f1' };

function setup() {
  const alerts = new InMemoryAlertRepository();
  const center = createAlertCenter({ alerts, ids: new SequentialIdGenerator() });
  const raise = (subject: AlertSubject, childId = 'ana', when = at) => center.raise({ familyId: 'f1', childId, subject, at: when });
  return { alerts, center, raise };
}

describe('Central de Alertas', () => {
  it('CA-002-10: o Alerta de uma Ocorrência aguardando confirmação some para todos quando qualquer Responsável a confirma', async () => {
    const { alerts, center, raise } = setup();
    await raise({ kind: 'awaiting-confirmation', occurrenceId: 'o1', taskId: 't1' });
    expect(await listAlertsUseCase({ alerts }, { actor: pai })).toHaveLength(1);

    const resolved = await center.resolve({ familyId: 'f1', action: { kind: 'occurrence-decided', occurrenceId: 'o1' }, by: 'mae', at: later });

    expect(resolved?.resolution).toEqual({ by: 'mae', at: later, via: 'action' });
    expect(await listAlertsUseCase({ alerts }, { actor: pai })).toEqual([]);
    expect(await listAlertsUseCase({ alerts }, { actor: mae })).toEqual([]);
    expect(await countOpenAlertsUseCase({ alerts }, pai)).toBe(0);
    expect(await listAlertsUseCase({ alerts }, { actor: pai, status: 'all' })).toEqual([resolved]);
  });

  it('cada tipo da spec 002 vira um Alerta da Família, e o selo conta os abertos', async () => {
    const { alerts, raise } = setup();
    await raise({ kind: 'help-requested', helpRequestId: 'h1', occurrenceId: null });
    await raise({ kind: 'awaiting-confirmation', occurrenceId: 'o1', taskId: 't1' });
    await raise({ kind: 'exchange-requested', exchangeRequestId: 'x1', rewardName: 'Sorvete', seeds: 8 });
    await raise({ kind: 'pattern-locked', lockedUntil: later });
    await raise({ kind: 'new-message', lastMessageId: 'm1' });
    await raise({ kind: 'time-up', occurrenceId: 'o2', taskId: 't2', limitMinutes: 60 });

    expect(await countOpenAlertsUseCase({ alerts }, mae)).toBe(6);
  });

  it('o mesmo assunto aberto não duplica: atualiza o Alerta que já está na central', async () => {
    const { alerts, raise } = setup();
    const first = await raise({ kind: 'new-message', lastMessageId: 'm1' });

    const again = await raise({ kind: 'new-message', lastMessageId: 'm2' }, 'ana', later);

    expect(again).toMatchObject({ id: first.id, count: 2, lastEventAt: later });
    expect(alerts.alerts).toHaveLength(1);
  });

  it('depois de resolvido, o mesmo assunto abre um Alerta novo', async () => {
    const { alerts, center, raise } = setup();
    const first = await raise({ kind: 'pattern-locked', lockedUntil: later });
    await center.resolve({ familyId: 'f1', action: { kind: 'pattern-unlocked', childId: 'ana' }, by: 'pai', at: later });

    const second = await raise({ kind: 'pattern-locked', lockedUntil: later }, 'ana', later);

    expect(second.id).not.toBe(first.id);
    expect(await countOpenAlertsUseCase({ alerts }, mae)).toBe(1);
  });

  it('a ação sem Alerta aberto não faz nada, e a de outra Família não resolve o desta', async () => {
    const { alerts, center, raise } = setup();
    await raise({ kind: 'exchange-requested', exchangeRequestId: 'x1', rewardName: 'Sorvete', seeds: 8 });

    expect(await center.resolve({ familyId: 'f1', action: { kind: 'help-resolved', helpRequestId: 'h9' }, by: 'mae', at })).toBeNull();
    expect(await center.resolve({ familyId: 'f2', action: { kind: 'exchange-decided', exchangeRequestId: 'x1' }, by: 'intruso', at })).toBeNull();
    expect(await countOpenAlertsUseCase({ alerts }, mae)).toBe(1);
  });

  it('só Responsáveis da própria Família veem a central e o selo', async () => {
    const { alerts, raise } = setup();
    await raise({ kind: 'new-message', lastMessageId: 'm1' });
    const crianca: Actor = { role: 'crianca', id: 'ana', familyId: 'f1' };
    const outraFamilia: Actor = { role: 'responsavel', id: 'x', familyId: 'f2' };

    await expect(listAlertsUseCase({ alerts }, { actor: crianca })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(countOpenAlertsUseCase({ alerts }, crianca)).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    expect(await listAlertsUseCase({ alerts }, { actor: outraFamilia })).toEqual([]);
  });

  it('a central mostra o fato mais recente primeiro', async () => {
    const { alerts, raise } = setup();
    await raise({ kind: 'new-message', lastMessageId: 'm1' }, 'ana', at);
    await raise({ kind: 'new-message', lastMessageId: 'm1' }, 'beto', later);

    expect((await listAlertsUseCase({ alerts }, { actor: mae })).map((alert) => alert.childId)).toEqual(['beto', 'ana']);
  });

  it('excluir uma Criança apaga os Alertas dela e só os dela (CA-002-09)', async () => {
    const { alerts, raise } = setup();
    await raise({ kind: 'new-message', lastMessageId: 'm1' }, 'ana');
    await raise({ kind: 'new-message', lastMessageId: 'm2' }, 'beto');
    await alerts.save({ ...(await raise({ kind: 'new-message', lastMessageId: 'm3' }, 'ana')), id: 'outra', familyId: 'f2' });

    await alerts.deleteByChild('f1', 'ana');

    expect(alerts.alerts.map((alert) => [alert.familyId, alert.childId])).toEqual([
      ['f1', 'beto'],
      ['f2', 'ana'],
    ]);
  });
});

