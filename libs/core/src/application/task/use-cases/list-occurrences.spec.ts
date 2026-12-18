import { anaWithTasks, taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { listOccurrencesUseCase } from './list-occurrences.ts';

describe('listar Ocorrências', () => {
  it('gera as Ocorrências do intervalo só com as Tarefas da família', async () => {
    const deps = await anaWithTasks([taskInput('Ler')], new Date('2026-12-10T09:00:00-03:00'));
    const query = { familyId: 'f1', childId: 'ana', from: calendarDate('2026-12-01'), to: calendarDate('2027-01-31') };
    // 62 dias de intervalo; a Tarefa existe de 10/12 a 31/01.
    expect(await listOccurrencesUseCase(deps, query)).toHaveLength(53);
    expect(await listOccurrencesUseCase(deps, { ...query, familyId: 'f2' })).toEqual([]);
  });

  it('recusa intervalo invertido ou maior que 62 dias', async () => {
    const deps = await anaWithTasks([]);
    const from = calendarDate('2026-12-01');
    await expect(
      listOccurrencesUseCase(deps, { familyId: 'f1', childId: 'ana', from, to: calendarDate('2026-11-30') }),
    ).rejects.toMatchObject({ code: 'occurrence.range-invalid' });
    await expect(
      listOccurrencesUseCase(deps, { familyId: 'f1', childId: 'ana', from, to: calendarDate('2027-02-01') }),
    ).rejects.toMatchObject({ code: 'occurrence.range-invalid' });
  });
});
