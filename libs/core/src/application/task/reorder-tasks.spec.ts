import { FixedClock, InMemoryTaskRepository, SequentialIds, StaticChildDirectory } from '../testing/fakes.ts';
import { createTask } from './create-task.ts';
import { deleteTask } from './delete-task.ts';
import { reorderTasks } from './reorder-tasks.ts';

async function setup() {
  const deps = {
    tasks: new InMemoryTaskRepository(),
    children: new StaticChildDirectory({ f1: ['ana'] }),
    ids: new SequentialIds('t'),
    clock: new FixedClock(new Date('2026-12-17T08:00:00-03:00')),
  };
  const base = { icon: 'star', skill: 'home', recurrence: { kind: 'daily' }, period: 'morning', seeds: 1 } as const;
  const ana = { kind: 'child', childId: 'ana' } as const;
  await createTask(deps, { familyId: 'f1', target: ana, task: { ...base, title: 'Café', schedule: { start: '07:00', end: '07:30' } } });
  await createTask(deps, { familyId: 'f1', target: ana, task: { ...base, title: 'Cama' } });
  await createTask(deps, { familyId: 'f1', target: ana, task: { ...base, title: 'Mochila', childCanReorder: true } });
  await createTask(deps, { familyId: 'f1', target: ana, task: { ...base, title: 'Tarde', period: 'afternoon' } });
  return deps;
}

const command = { familyId: 'f1', childId: 'ana', period: 'morning' as const };

describe('Reordenar Tarefas', () => {
  it('CA-001-20: a criança é recusada ao reordenar uma Tarefa com horário', async () => {
    const deps = await setup();
    await expect(reorderTasks(deps, { ...command, taskId: 't1', toIndex: 2, role: 'crianca' })).rejects.toMatchObject({
      code: 'task.reorder-scheduled',
    });
  });

  it('CA-001-20: a criança é recusada ao reordenar uma Tarefa sem horário e sem permissão', async () => {
    const deps = await setup();
    await expect(reorderTasks(deps, { ...command, taskId: 't2', toIndex: 0, role: 'crianca' })).rejects.toMatchObject({
      code: 'task.reorder-not-allowed',
    });
    expect((await deps.tasks.findById('t2'))?.position).toBe(1);
  });

  it('a criança reordena a Tarefa com permissão, só dentro do período, e a nova ordem é salva', async () => {
    const deps = await setup();
    const reordered = await reorderTasks(deps, { ...command, taskId: 't3', toIndex: 0, role: 'crianca' });
    expect(reordered.map((t) => t.id)).toEqual(['t3', 't1', 't2']);
    expect((await deps.tasks.findById('t2'))?.position).toBe(2);
  });

  it('Tarefa excluída sai da ordem do período', async () => {
    const deps = await setup();
    await deleteTask(deps, { familyId: 'f1', taskId: 't1' });
    const reordered = await reorderTasks(deps, { ...command, taskId: 't2', toIndex: 1, role: 'responsavel' });
    expect(reordered.map((t) => t.id)).toEqual(['t3', 't2']);
  });
});
