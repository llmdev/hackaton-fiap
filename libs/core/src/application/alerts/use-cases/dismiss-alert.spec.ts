import { FixedClock } from '../../../adapters/in-memory/fixed-clock.ts';
import { InMemoryAlertRepository } from '../../../adapters/in-memory/in-memory-alert-repository.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { createAlertCenter } from './alert-center.ts';
import { dismissAlertUseCase } from './dismiss-alert.ts';
import { countOpenAlertsUseCase } from './list-alerts.ts';

const at = new Date('2027-01-10T10:00:00-03:00');
const mae: Actor = { role: 'responsavel', id: 'mae', familyId: 'f1' };
const pai: Actor = { role: 'responsavel', id: 'pai', familyId: 'f1' };

async function setup() {
  const alerts = new InMemoryAlertRepository();
  const clock = new FixedClock(at);
  const center = createAlertCenter({ alerts, ids: new SequentialIdGenerator() });
  const alert = await center.raise({
    familyId: 'f1',
    childId: 'ana',
    subject: { kind: 'time-up', occurrenceId: 'o1', taskId: 't1', limitMinutes: 60 },
    at,
  });
  return { alerts, clock, alert };
}

describe('Dispensar um Alerta', () => {
  it('o "tempo esgotado", sem ação correspondente, sai da central para todos quando um Responsável o dispensa', async () => {
    const { alerts, clock, alert } = await setup();
    clock.advanceMinutes(5);

    const dismissed = await dismissAlertUseCase({ alerts, clock }, { actor: mae, alertId: alert.id });

    expect(dismissed.resolution).toEqual({ by: 'mae', at: clock.now(), via: 'manual' });
    expect(await countOpenAlertsUseCase({ alerts }, pai)).toBe(0);
  });

  it('dispensar de novo não muda quem resolveu', async () => {
    const { alerts, clock, alert } = await setup();
    await dismissAlertUseCase({ alerts, clock }, { actor: mae, alertId: alert.id });

    const again = await dismissAlertUseCase({ alerts, clock }, { actor: pai, alertId: alert.id });

    expect(again.resolution?.by).toBe('mae');
  });

  it('recusa a Criança, e o Alerta de outra Família é tratado como inexistente', async () => {
    const { alerts, clock, alert } = await setup();
    const crianca: Actor = { role: 'crianca', id: 'ana', familyId: 'f1' };
    const outraFamilia: Actor = { role: 'responsavel', id: 'x', familyId: 'f2' };

    await expect(dismissAlertUseCase({ alerts, clock }, { actor: crianca, alertId: alert.id })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    await expect(dismissAlertUseCase({ alerts, clock }, { actor: outraFamilia, alertId: alert.id })).rejects.toMatchObject({
      code: 'alert.not-found',
    });
    expect(await countOpenAlertsUseCase({ alerts }, mae)).toBe(1);
  });
});
