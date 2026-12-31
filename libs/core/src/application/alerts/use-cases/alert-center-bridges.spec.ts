import { FixedClock } from '../../../adapters/in-memory/fixed-clock.ts';
import { InMemoryAlertRepository } from '../../../adapters/in-memory/in-memory-alert-repository.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import { createAlertCenter } from './alert-center.ts';
import { alertCenterPatternLockAlerts, alertCenterTimeUpAlerts } from './alert-center-bridges.ts';

const at = new Date('2027-01-10T10:00:00-03:00');
const lockedUntil = new Date('2027-01-10T10:05:00-03:00');

function setup() {
  const alerts = new InMemoryAlertRepository();
  const center = createAlertCenter({ alerts, ids: new SequentialIdGenerator() });
  return { alerts, center };
}

describe('Portas antigas ligadas à central', () => {
  it('o login por padrão pausado vira Alerta da Família, com a hora do relógio', async () => {
    const { alerts, center } = setup();

    await alertCenterPatternLockAlerts(center, new FixedClock(at)).send({ familyId: 'f1', childId: 'ana', childNickname: 'Ana', lockedUntil });

    expect(alerts.alerts).toEqual([
      expect.objectContaining({ familyId: 'f1', childId: 'ana', subject: { kind: 'pattern-locked', lockedUntil }, createdAt: at }),
    ]);
  });

  it('CA-001-25: o tempo esgotado vira Alerta "tempo esgotado" para os Responsáveis', async () => {
    const { alerts, center } = setup();

    await alertCenterTimeUpAlerts(center).send({ occurrenceId: 'o1', familyId: 'f1', childId: 'ana', taskId: 't1', limitMinutes: 60, at });

    expect(alerts.alerts).toEqual([
      expect.objectContaining({
        familyId: 'f1',
        childId: 'ana',
        subject: { kind: 'time-up', occurrenceId: 'o1', taskId: 't1', limitMinutes: 60 },
        createdAt: at,
      }),
    ]);
  });
});
