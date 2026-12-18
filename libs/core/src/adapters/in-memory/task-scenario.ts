// Cenário comum aos testes dos casos de uso de Tarefa (não exportado no index).
import { createTaskUseCase } from '../../application/task/use-cases/create-task.ts';
import type { TaskInput } from '../../domain/task/entities/task.ts';
import { inMemoryTaskPorts } from './in-memory-task-ports.ts';

/** Uma Tarefa diária de manhã, com 2 sementes; `overrides` muda o que o teste precisa. */
export const taskInput = (title: string, overrides: Partial<TaskInput> = {}): TaskInput => ({
  title,
  icon: 'star',
  skill: 'home',
  recurrence: { kind: 'daily' },
  period: 'morning',
  seeds: 2,
  ...overrides,
});

/** Cria Tarefas para a criança `ana` da família `f1`, na ordem dada; os ids são `id-1`, `id-2`, … */
export async function anaWithTasks(inputs: readonly TaskInput[], now?: Date) {
  const deps = inMemoryTaskPorts(now);
  for (const task of inputs) {
    await createTaskUseCase(deps, { familyId: 'f1', target: { kind: 'child', childId: 'ana' }, task });
  }
  return deps;
}
