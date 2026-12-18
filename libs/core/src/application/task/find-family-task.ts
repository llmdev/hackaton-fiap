import { DomainError } from '../../domain/shared/domain-error.ts';
import type { Task } from '../../domain/task/task.ts';
import type { TaskRepository } from './ports.ts';

/** Busca a Tarefa só dentro da Família: Tarefa de outra família é tratada como inexistente. */
export async function findFamilyTask(tasks: TaskRepository, familyId: string, taskId: string): Promise<Task> {
  const task = await tasks.findById(taskId);
  if (!task || task.familyId !== familyId) {
    throw new DomainError('task.not-found', 'Tarefa não encontrada.');
  }
  return task;
}
