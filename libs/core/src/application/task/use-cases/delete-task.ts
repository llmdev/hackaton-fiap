import { endTask, type Task } from '../../../domain/task/entities/task.ts';
import type { Clock } from '../../ports/clock.ts';
import { getToday } from './get-today.ts';
import { findFamilyTask } from './find-family-task.ts';
import type { TaskRepository } from '../ports/task-repository.ts';

export interface DeleteTaskCommand {
  readonly familyId: string;
  readonly taskId: string;
}

export interface DeleteTaskDeps {
  readonly tasks: TaskRepository;
  readonly clock: Clock;
}

/** Exclui a Tarefa: encerra as Ocorrências futuras e preserva o histórico. */
export async function deleteTaskUseCase(deps: DeleteTaskDeps, command: DeleteTaskCommand): Promise<Task> {
  const task = await findFamilyTask(deps.tasks, command.familyId, command.taskId);
  const ended = endTask(task, getToday(deps.clock));
  await deps.tasks.save(ended);
  return ended;
}
