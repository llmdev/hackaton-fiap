import { anaWithTasks, taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { deleteTaskUseCase } from './delete-task.ts';
import { reorderTasksUseCase } from './reorder-tasks.ts';

// id-1: Café, com horário; id-2: Cama, sem permissão; id-3: Mochila, com permissão; id-4: de tarde.
const setup = () =>
  anaWithTasks([
    taskInput('Café', { schedule: { start: '07:00', end: '07:30' } }),
    taskInput('Cama'),
    taskInput('Mochila', { childCanReorder: true }),
    taskInput('Tarde', { period: 'afternoon' }),
  ]);

const command = { familyId: 'f1', childId: 'ana', period: 'morning' as const };

describe('reordenar Tarefas', () => {
  it('CA-001-20: a criança é recusada ao reordenar uma Tarefa com horário', async () => {
    const deps = await setup();
    await expect(
      reorderTasksUseCase(deps, { ...command, taskId: 'id-1', toIndex: 2, role: 'crianca' }),
    ).rejects.toMatchObject({ code: 'task.reorder-scheduled' });
  });

  it('CA-001-20: a criança é recusada ao reordenar uma Tarefa sem horário e sem permissão', async () => {
    const deps = await setup();
    await expect(
      reorderTasksUseCase(deps, { ...command, taskId: 'id-2', toIndex: 0, role: 'crianca' }),
    ).rejects.toMatchObject({ code: 'task.reorder-not-allowed' });
    expect((await deps.tasks.findById('id-2'))?.position).toBe(1);
  });

  it('a criança reordena a Tarefa com permissão, só dentro do período, e a nova ordem é salva', async () => {
    const deps = await setup();
    const reordered = await reorderTasksUseCase(deps, { ...command, taskId: 'id-3', toIndex: 0, role: 'crianca' });
    expect(reordered.map((t) => t.id)).toEqual(['id-3', 'id-1', 'id-2']);
    expect((await deps.tasks.findById('id-2'))?.position).toBe(2);
  });

  it('Tarefa excluída sai da ordem do período', async () => {
    const deps = await setup();
    await deleteTaskUseCase(deps, { familyId: 'f1', taskId: 'id-1' });
    const reordered = await reorderTasksUseCase(deps, { ...command, taskId: 'id-2', toIndex: 1, role: 'responsavel' });
    expect(reordered.map((t) => t.id)).toEqual(['id-3', 'id-2']);
  });
});
