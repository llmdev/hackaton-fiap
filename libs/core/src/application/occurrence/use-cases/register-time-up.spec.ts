import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { RecordingTimeUpAlerts } from '../../../adapters/in-memory/recording-time-up-alerts.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { occurrenceClock } from '../../../domain/occurrence/entities/occurrence-timing.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';
import { extendFocusUseCase, pauseOccurrenceUseCase, resumeOccurrenceUseCase, startOccurrenceUseCase } from './occurrence-progress.ts';
import { registerTimeUpUseCase } from './register-time-up.ts';

async function videoGameDay() {
  const deps = await anaDay([taskInput('Videogame', { timing: { kind: 'max', limitMinutes: 60 }, confirmation: { kind: 'autonomous' } })]);
  return { ...deps, alerts: new RecordingTimeUpAlerts() };
}

describe('tempo esgotado', () => {
  it('CA-001-25: quando os 60 min acabam, os Responsáveis recebem o Alerta uma vez e o saldo não muda', async () => {
    const deps = await videoGameDay();
    const command = { actor: ana, taskId: 'id-1' };
    await startOccurrenceUseCase(deps, command);
    deps.clock.advanceMinutes(60);

    const [first, second] = await Promise.all([registerTimeUpUseCase(deps, command), registerTimeUpUseCase(deps, command)]);

    expect(deps.alerts.sent).toHaveLength(1);
    expect(deps.alerts.sent[0]).toMatchObject({ familyId: 'f1', childId: 'ana', taskId: 'id-1', limitMinutes: 60 });
    expect(occurrenceClock(first, deps.clock.now())?.finished).toBe(true);
    expect(second.history.filter((event) => event.kind === 'time-up')).toHaveLength(1);
    expect(deps.seeds.credits).toHaveLength(0);
    expect((await registerTimeUpUseCase(deps, command)).status).toBe('in-progress');
    expect(deps.alerts.sent).toHaveLength(1);
  });

  it('antes do limite, recusa e não manda Alerta', async () => {
    const deps = await videoGameDay();
    const command = { actor: ana, taskId: 'id-1' };
    await startOccurrenceUseCase(deps, command);
    deps.clock.advanceMinutes(30);
    await expect(registerTimeUpUseCase(deps, command)).rejects.toMatchObject({ code: 'occurrence.time-not-up' });
    expect(deps.alerts.sent).toHaveLength(0);
  });

  it('só a criança avisa pelo próprio dia', async () => {
    const deps = await videoGameDay();
    await expect(registerTimeUpUseCase(deps, { actor: mom, taskId: 'id-1' })).rejects.toMatchObject({ code: 'access.child-only' });
  });
});

describe('Modo Foco pelos casos de uso', () => {
  const guided = (minimumTime: boolean) =>
    taskInput('Ler', { timing: { kind: 'guided', durationMinutes: 20, minimumTime }, confirmation: { kind: 'autonomous' } });

  it('CA-001-22: com tempo mínimo e 12 min em foco, "Terminei" é recusado com quanto falta', async () => {
    const deps = await anaDay([guided(true)]);
    const command = { actor: ana, taskId: 'id-1' };
    await startOccurrenceUseCase(deps, command);
    deps.clock.advanceMinutes(12);
    await expect(completeOccurrenceUseCase(deps, command)).rejects.toMatchObject({
      code: 'occurrence.minimum-time-not-reached',
      remainingSeconds: 8 * 60,
    });
    deps.clock.advanceMinutes(8);
    expect((await completeOccurrenceUseCase(deps, command)).status).toBe('completed');
  });

  it('CA-001-24: pausa aos 8 min, sai, volta e o relógio continua dos 8; no fim pede mais tempo', async () => {
    const deps = await anaDay([guided(false)]);
    const command = { actor: ana, taskId: 'id-1' };
    await startOccurrenceUseCase(deps, command);
    deps.clock.advanceMinutes(8);
    await pauseOccurrenceUseCase(deps, command);
    deps.clock.advanceMinutes(90);
    const resumed = await resumeOccurrenceUseCase(deps, command);
    expect(occurrenceClock(resumed, deps.clock.now())?.elapsedMs).toBe(8 * 60_000);

    deps.clock.advanceMinutes(12);
    const extended = await extendFocusUseCase(deps, command);
    expect(occurrenceClock(extended, deps.clock.now())).toMatchObject({ totalMs: 25 * 60_000, remainingMs: 5 * 60_000 });
  });
});
