import { anaWithTasks, taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { deleteTaskUseCase } from './delete-task.ts';
import { listOccurrencesUseCase } from './list-occurrences.ts';

describe('excluir Tarefa', () => {
  it('encerra as Ocorrências a partir de amanhã e preserva o histórico', async () => {
    const deps = await anaWithTasks([taskInput('Ler')], new Date('2026-12-14T09:00:00-03:00'));
    deps.clock.advanceDays(3);

    await deleteTaskUseCase(deps, { familyId: 'f1', taskId: 'id-1' });

    const week = { familyId: 'f1', childId: 'ana', from: calendarDate('2026-12-14'), to: calendarDate('2026-12-20') };
    const occurrences = await listOccurrencesUseCase(deps, week);
    expect(occurrences.map((o) => o.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('Tarefa de outra família é tratada como inexistente', async () => {
    const deps = await anaWithTasks([taskInput('Ler')]);
    await expect(deleteTaskUseCase(deps, { familyId: 'f2', taskId: 'id-1' })).rejects.toMatchObject({
      code: 'task.not-found',
    });
  });
});
