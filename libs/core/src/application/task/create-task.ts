import { DomainError } from '../../domain/shared/domain-error.ts';
import { buildTask, type Task, type TaskInput } from '../../domain/task/task.ts';
import type { Clock } from '../ports/clock.ts';
import type { IdGenerator } from '../ports/id-generator.ts';
import { getToday } from '../shared/get-today.ts';
import type { ChildDirectory, TaskRepository } from './ports.ts';

/** Para uma Criança, ou "para todas as crianças" (uma cópia independente por criança). */
export type TaskTarget = { readonly kind: 'child'; readonly childId: string } | { readonly kind: 'all-children' };

export interface CreateTaskCommand {
  readonly familyId: string;
  readonly target: TaskTarget;
  readonly task: TaskInput;
}

export interface CreateTaskDeps {
  readonly tasks: TaskRepository;
  readonly children: ChildDirectory;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

async function nextPosition(tasks: TaskRepository, childId: string): Promise<number> {
  const existing = await tasks.listByChild(childId);
  return existing.reduce((max, task) => Math.max(max, task.position), -1) + 1;
}

export async function createTask(deps: CreateTaskDeps, command: CreateTaskCommand): Promise<Task[]> {
  const familyChildren = await deps.children.listChildIds(command.familyId);
  const { target } = command;
  if (target.kind === 'child' && !familyChildren.includes(target.childId)) {
    throw new DomainError('task.child-not-in-family', 'Esta criança não faz parte da família.');
  }
  const childIds = target.kind === 'child' ? [target.childId] : familyChildren;
  if (childIds.length === 0) {
    throw new DomainError('task.no-children', 'Cadastre uma criança antes de criar tarefas.');
  }
  const today = getToday(deps.clock);
  const created: Task[] = [];
  for (const childId of childIds) {
    created.push(
      buildTask({
        id: deps.ids.next(),
        familyId: command.familyId,
        childId,
        position: await nextPosition(deps.tasks, childId),
        today,
        input: command.task,
      }),
    );
  }
  await deps.tasks.saveMany(created);
  return created;
}
