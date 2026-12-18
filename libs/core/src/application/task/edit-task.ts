import { reviseTask, type Task, type TaskChanges } from '../../domain/task/task.ts';
import type { Clock } from '../ports/clock.ts';
import { getToday } from '../shared/get-today.ts';
import { findFamilyTask } from './find-family-task.ts';
import type { TaskRepository } from './ports.ts';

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
export async function editTask(deps: EditTaskDeps, command: EditTaskCommand): Promise<Task> {
  const task = await findFamilyTask(deps.tasks, command.familyId, command.taskId);
  const edited = reviseTask(task, command.changes, getToday(deps.clock));
  await deps.tasks.save(edited);
  return edited;
}
