import { inMemoryTaskPorts } from '../../../adapters/in-memory/in-memory-task-ports.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { createTaskUseCase } from './create-task.ts';
import { editTaskUseCase } from './edit-task.ts';
import { listOccurrencesUseCase } from './list-occurrences.ts';

const input = taskInput('Arrumar a cama', { skill: 'organization', seeds: 3 });

describe('criar Tarefa', () => {
  it('CA-001-03: "para todas as crianças" numa família com 2 crianças salva 2 Tarefas independentes, uma por criança', async () => {
    const deps = inMemoryTaskPorts();

    const created = await createTaskUseCase(deps, { familyId: 'f1', target: { kind: 'all-children' }, task: input });

    expect(created.map((t) => [t.id, t.childId])).toEqual([
      ['id-1', 'ana'],
      ['id-2', 'bia'],
    ]);
    expect(await deps.tasks.listByChild('ana')).toHaveLength(1);
    expect(await deps.tasks.listByChild('bia')).toHaveLength(1);
  });

  it('CA-001-03: editar a cópia de uma criança não muda a da outra', async () => {
    const deps = inMemoryTaskPorts();
    await createTaskUseCase(deps, { familyId: 'f1', target: { kind: 'all-children' }, task: input });

    await editTaskUseCase(deps, { familyId: 'f1', taskId: 'id-1', changes: { seeds: 7 } });

    const tomorrow = calendarDate('2026-12-18');
    const range = { familyId: 'f1', from: tomorrow, to: tomorrow };
    const [ana] = await listOccurrencesUseCase(deps, { ...range, childId: 'ana' });
    const [bia] = await listOccurrencesUseCase(deps, { ...range, childId: 'bia' });
    expect(ana?.definition.seeds).toBe(7);
    expect(bia?.definition.seeds).toBe(3);
  });

  it('cria para uma criança, no fim da ordem do responsável, valendo a partir de hoje', async () => {
    const deps = inMemoryTaskPorts();
    const ana = { kind: 'child', childId: 'ana' } as const;
    await createTaskUseCase(deps, { familyId: 'f1', target: ana, task: input });
    const [second] = await createTaskUseCase(deps, { familyId: 'f1', target: ana, task: input });
    expect(second?.position).toBe(1);
    expect(second?.revisions[0].effectiveFrom).toBe('2026-12-17');
  });

  it('recusa criança de outra família e família sem crianças', async () => {
    const deps = inMemoryTaskPorts();
    await expect(
      createTaskUseCase(deps, { familyId: 'f1', target: { kind: 'child', childId: 'caio' }, task: input }),
    ).rejects.toMatchObject({ code: 'task.child-not-in-family' });
    await expect(
      createTaskUseCase(deps, { familyId: 'sem-criancas', target: { kind: 'all-children' }, task: input }),
    ).rejects.toMatchObject({ code: 'task.no-children' });
  });
});
