import { currentDefinition, type Period, type Task } from '../../../domain/task/entities/task.ts';
import { moveTask, type ReorderRole } from '../../../domain/task/rules/task-order.ts';
import type { TaskRepository } from '../ports/task-repository.ts';

export interface ReorderTasksCommand {
  readonly familyId: string;
  readonly childId: string;
  readonly period: Period;
  readonly taskId: string;
  readonly toIndex: number;
  readonly role: ReorderRole;
}

export interface ReorderTasksDeps {
  readonly tasks: TaskRepository;
}

/** Muda a ordem de uma Tarefa dentro do período e devolve o período na nova ordem. */
export async function reorderTasksUseCase(deps: ReorderTasksDeps, command: ReorderTasksCommand): Promise<Task[]> {
  const tasksInPeriod = (await deps.tasks.listByChild(command.childId)).filter(
    (task) =>
      task.familyId === command.familyId && task.endsFrom === null && currentDefinition(task).period === command.period,
  );
  const reordered = moveTask(tasksInPeriod, command.taskId, command.toIndex, command.role);
  await deps.tasks.saveMany(reordered);
  return reordered;
}
