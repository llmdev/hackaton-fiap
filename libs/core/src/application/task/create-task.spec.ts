import { calendarDate } from '../../domain/shared/calendar-date.ts';
import type { TaskInput } from '../../domain/task/task.ts';
import { FixedClock, InMemoryChoiceRepository, InMemoryTaskRepository, SequentialIds, StaticChildDirectory } from '../testing/fakes.ts';
import { createTask } from './create-task.ts';
import { editTask } from './edit-task.ts';
import { listOccurrences } from './list-occurrences.ts';

const input: TaskInput = {
  title: 'Arrumar a cama',
  icon: 'bed',
  skill: 'organization',
  recurrence: { kind: 'daily' },
  period: 'morning',
  seeds: 3,
};

function setup() {
  const deps = {
    tasks: new InMemoryTaskRepository(),
    choices: new InMemoryChoiceRepository(),
    children: new StaticChildDirectory({ f1: ['ana', 'bia'], f2: ['caio'], vazia: [] }),
    ids: new SequentialIds('t'),
    clock: new FixedClock(new Date('2026-12-17T12:00:00-03:00')),
  };
  return deps;
}

describe('Criar Tarefa', () => {
  it('CA-001-03: "para todas as crianças" numa família com 2 crianças salva 2 Tarefas independentes, uma por criança', async () => {
    const deps = setup();

    const created = await createTask(deps, { familyId: 'f1', target: { kind: 'all-children' }, task: input });

    expect(created.map((t) => [t.id, t.childId])).toEqual([
      ['t1', 'ana'],
      ['t2', 'bia'],
    ]);
    expect(await deps.tasks.listByChild('ana')).toHaveLength(1);
    expect(await deps.tasks.listByChild('bia')).toHaveLength(1);
  });

  it('CA-001-03: editar a cópia de uma criança não muda a da outra', async () => {
    const deps = setup();
    await createTask(deps, { familyId: 'f1', target: { kind: 'all-children' }, task: input });

    await editTask(deps, { familyId: 'f1', taskId: 't1', changes: { seeds: 7 } });

    const tomorrow = calendarDate('2026-12-18');
    const ana = await listOccurrences(deps, { familyId: 'f1', childId: 'ana', from: tomorrow, to: tomorrow });
    const bia = await listOccurrences(deps, { familyId: 'f1', childId: 'bia', from: tomorrow, to: tomorrow });
    expect(ana[0]?.definition.seeds).toBe(7);
    expect(bia[0]?.definition.seeds).toBe(3);
  });

  it('cria para uma criança, no fim da ordem do responsável', async () => {
    const deps = setup();
    await createTask(deps, { familyId: 'f1', target: { kind: 'child', childId: 'ana' }, task: input });
    const [second] = await createTask(deps, { familyId: 'f1', target: { kind: 'child', childId: 'ana' }, task: input });
    expect(second?.position).toBe(1);
    expect(second?.revisions[0].effectiveFrom).toBe('2026-12-17');
  });

  it('recusa criança de outra família e família sem crianças', async () => {
    const deps = setup();
    await expect(
      createTask(deps, { familyId: 'f1', target: { kind: 'child', childId: 'caio' }, task: input }),
    ).rejects.toMatchObject({ code: 'task.child-not-in-family' });
    await expect(
      createTask(deps, { familyId: 'vazia', target: { kind: 'all-children' }, task: input }),
    ).rejects.toMatchObject({ code: 'task.no-children' });
  });
});
