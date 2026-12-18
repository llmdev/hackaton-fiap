import { calendarDate } from '../../domain/shared/calendar-date.ts';
import { FixedClock, InMemoryChoiceRepository, InMemoryTaskRepository, SequentialIds, StaticChildDirectory } from '../testing/fakes.ts';
import { createTask } from './create-task.ts';
import { deleteTask } from './delete-task.ts';
import { editTask } from './edit-task.ts';
import { listOccurrences } from './list-occurrences.ts';

async function setup() {
  const deps = {
    tasks: new InMemoryTaskRepository(),
    choices: new InMemoryChoiceRepository(),
    children: new StaticChildDirectory({ f1: ['ana'] }),
    ids: new SequentialIds('t'),
    // A Tarefa foi criada em 10/12.
    clock: new FixedClock(new Date('2026-12-10T09:00:00-03:00')),
  };
  await createTask(deps, {
    familyId: 'f1',
    target: { kind: 'child', childId: 'ana' },
    task: { title: 'Ler', icon: 'book', skill: 'studies', recurrence: { kind: 'daily' }, period: 'evening', seeds: 2 },
  });
  // Hoje é 17/12.
  deps.clock.set(new Date('2026-12-17T15:00:00-03:00'));
  return deps;
}

const week = { familyId: 'f1', childId: 'ana', from: calendarDate('2026-12-14'), to: calendarDate('2026-12-20') };

describe('Editar e excluir Tarefa', () => {
  it('CA-001-02: uma Tarefa editada hoje muda só as Ocorrências futuras; as passadas ficam como eram', async () => {
    const deps = await setup();

    await editTask(deps, { familyId: 'f1', taskId: 't1', changes: { title: 'Ler 15 minutos', seeds: 4 } });

    const occurrences = await listOccurrences(deps, week);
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

  it('excluir encerra as Ocorrências futuras e preserva o histórico', async () => {
    const deps = await setup();

    await deleteTask(deps, { familyId: 'f1', taskId: 't1' });

    const occurrences = await listOccurrences(deps, week);
    expect(occurrences.map((o) => o.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('Tarefa de outra família é tratada como inexistente', async () => {
    const deps = await setup();
    await expect(editTask(deps, { familyId: 'f2', taskId: 't1', changes: { seeds: 1 } })).rejects.toMatchObject({
      code: 'task.not-found',
    });
    await expect(deleteTask(deps, { familyId: 'f1', taskId: 'nao-existe' })).rejects.toMatchObject({
      code: 'task.not-found',
    });
  });

  it('recusa intervalo invertido ou longo demais', async () => {
    const deps = await setup();
    await expect(listOccurrences(deps, { ...week, from: week.to, to: week.from })).rejects.toMatchObject({
      code: 'occurrence.range-invalid',
    });
    await expect(
      listOccurrences(deps, { ...week, from: calendarDate('2026-12-01'), to: calendarDate('2027-02-01') }),
    ).rejects.toMatchObject({ code: 'occurrence.range-invalid' });
    expect(
      await listOccurrences(deps, { ...week, from: calendarDate('2026-12-01'), to: calendarDate('2027-01-31') }),
    ).toHaveLength(53);
  });
});
