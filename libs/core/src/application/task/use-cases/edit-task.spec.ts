import { anaWithTasks, taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { editTaskUseCase } from './edit-task.ts';
import { listOccurrencesUseCase } from './list-occurrences.ts';

const week = { familyId: 'f1', childId: 'ana', from: calendarDate('2026-12-14'), to: calendarDate('2026-12-20') };

describe('editar Tarefa', () => {
  it('CA-001-02: uma Tarefa editada hoje muda só as Ocorrências futuras; as passadas ficam como eram', async () => {
    // Criada em 10/12; hoje é 17/12.
    const deps = await anaWithTasks([taskInput('Ler', { seeds: 2 })], new Date('2026-12-10T09:00:00-03:00'));
    deps.clock.advanceDays(7);

    await editTaskUseCase(deps, { familyId: 'f1', taskId: 'id-1', changes: { title: 'Ler 15 minutos', seeds: 4 } });

    const occurrences = await listOccurrencesUseCase(deps, week);
    expect(occurrences.map((o) => [o.date, o.definition.title, o.definition.seeds])).toEqual([
      ['2026-12-14', 'Ler', 2],
      ['2026-12-15', 'Ler', 2],
      ['2026-12-16', 'Ler', 2],
      ['2026-12-17', 'Ler', 2],
      ['2026-12-18', 'Ler 15 minutos', 4],
      ['2026-12-19', 'Ler 15 minutos', 4],
      ['2026-12-20', 'Ler 15 minutos', 4],
    ]);
  });

  it('Tarefa de outra família é tratada como inexistente', async () => {
    const deps = await anaWithTasks([taskInput('Ler')]);
    await expect(editTaskUseCase(deps, { familyId: 'f2', taskId: 'id-1', changes: { seeds: 1 } })).rejects.toMatchObject({
      code: 'task.not-found',
    });
    await expect(editTaskUseCase(deps, { familyId: 'f1', taskId: 'x', changes: {} })).rejects.toMatchObject({
      code: 'task.not-found',
    });
  });
});
