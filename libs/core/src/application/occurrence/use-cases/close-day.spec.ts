import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import type { SkillDayRepository } from '../../progress/ports/skill-day-repository.ts';
import { skillLevelOf } from '../../progress/use-cases/reward-occurrence.ts';
import { closeDayUseCase } from './close-day.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';
import { confirmOccurrenceUseCase } from './confirm-occurrence.ts';
import { startOccurrenceUseCase } from './occurrence-progress.ts';

const today = calendarDate('2026-12-17');
const close = { familyId: 'f1', childId: 'ana', date: today };
const levels = async (skillDays: SkillDayRepository) => [
  await skillLevelOf(skillDays, 'ana', 'home'),
  await skillLevelOf(skillDays, 'ana', 'organization'),
];

async function dayWithFourTasks() {
  const deps = await anaDay([
    taskInput('Arrumar a cama', { confirmation: { kind: 'autonomous' }, seeds: 2 }),
    taskInput('Ler', { confirmation: { kind: 'guardian' }, seeds: 3 }),
    taskInput('Tomar banho', { confirmation: { kind: 'autonomous' } }),
    taskInput('Regar as plantas', { confirmation: { kind: 'autonomous' }, skill: 'organization' }),
  ]);
  deps.skillDays.givePoints('ana', 'home', 7);
  await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
  await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });
  await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-3' });
  return deps;
}

describe('encerrar o dia', () => {
  it('CA-001-08: Ocorrência Pendente no fim do dia vira Não realizada e o saldo e os níveis não mudam', async () => {
    const deps = await dayWithFourTasks();
    const balanceBefore = deps.seeds.balanceOf('ana');
    const levelsBefore = await levels(deps.skillDays);
    deps.clock.advanceDays(1);

    const closed = await closeDayUseCase(deps, close);

    expect(closed.map((occurrence) => [occurrence.taskId, occurrence.status])).toEqual([
      ['id-1', 'completed'],
      ['id-2', 'awaiting-confirmation'],
      ['id-3', 'not-done'],
      ['id-4', 'not-done'],
    ]);
    expect(deps.seeds.balanceOf('ana')).toBe(balanceBefore);
    expect(await levels(deps.skillDays)).toEqual(levelsBefore);
    // Fica no histórico do dia.
    expect((await deps.occurrences.findById('id-4@2026-12-17'))?.status).toBe('not-done');
  });

  it('Não realizada não passa para o dia seguinte nem pode mais ser concluída', async () => {
    const deps = await dayWithFourTasks();
    deps.clock.advanceDays(1);
    await closeDayUseCase(deps, close);

    // No dia seguinte, a Tarefa tem uma Ocorrência nova, Pendente.
    const tomorrow = await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-4' });
    expect(tomorrow).toMatchObject({ date: '2026-12-18', status: 'in-progress' });
    expect((await deps.occurrences.listByChild('ana', today, today)).map((occurrence) => occurrence.status)).toContain('not-done');
  });

  it('o que aguardava confirmação continua confirmável depois do fim do dia', async () => {
    const deps = await dayWithFourTasks();
    deps.clock.advanceDays(1);
    await closeDayUseCase(deps, close);
    const confirmed = await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: 'id-2@2026-12-17' });
    expect(confirmed.status).toBe('confirmed');
  });

  it('rodar de novo não muda nada, e o dia de hoje ainda não pode ser encerrado', async () => {
    const deps = await dayWithFourTasks();
    await expect(closeDayUseCase(deps, close)).rejects.toMatchObject({ code: 'occurrence.day-not-over' });
    deps.clock.advanceDays(1);
    const first = await closeDayUseCase(deps, close);
    const second = await closeDayUseCase(deps, close);
    expect(second).toEqual(first);
    expect(second.flatMap((occurrence) => occurrence.history).filter((event) => event.kind === 'not-done')).toHaveLength(2);
  });
});
