import { reviseTask, type Task, type TaskChanges } from '../../../domain/task/entities/task.ts';
import type { Clock } from '../../ports/clock.ts';
import { getToday } from './get-today.ts';
import { findFamilyTask } from './find-family-task.ts';
import type { TaskRepository } from '../ports/task-repository.ts';

export interface EditTaskCommand {
  readonly familyId: string;
  readonly taskId: string;
  readonly changes: TaskChanges;
}

export interface EditTaskDeps {
  readonly tasks: TaskRepository;
  readonly clock: Clock;
}

/** Edita a Tarefa: muda só as Ocorrências futuras (a partir de amanhã). */
export async function editTaskUseCase(deps: EditTaskDeps, command: EditTaskCommand): Promise<Task> {
  const task = await findFamilyTask(deps.tasks, command.familyId, command.taskId);
  const edited = reviseTask(task, command.changes, getToday(deps.clock));
  await deps.tasks.save(edited);
  return edited;
}
