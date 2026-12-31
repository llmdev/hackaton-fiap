import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Choice } from '../../../domain/task/entities/choice.ts';
import { currentDefinition, type Task } from '../../../domain/task/entities/task.ts';
import { planOccurrences } from '../../../domain/task/rules/occurrence-schedule.ts';
import { assertCanReorder } from '../../../domain/task/rules/task-order.ts';
import type { Clock } from '../../ports/clock.ts';
import type { ChoiceRepository } from '../ports/choice-repository.ts';
import type { TaskRepository } from '../ports/task-repository.ts';
import { chooseTaskUseCase } from './choose-task.ts';
import { getToday } from './get-today.ts';
import { reorderTasksUseCase } from './reorder-tasks.ts';

// "Eu escolho" (RF13) pela sessão da criança: ela escolhe 1 entre as Tarefas oferecidas e muda a ordem das
// Tarefas que têm a permissão. Os casos de uso recebem o Actor e delegam aos que recebem a Criança.

export interface ChooseMyTaskCommand {
  readonly choiceId: string;
  readonly taskId: string;
}

/** A criança escolhe uma Tarefa de uma Escolha dela (CA-001-19). A de outra criança é tratada como inexistente. */
export async function chooseMyTaskUseCase(
  deps: { readonly choices: ChoiceRepository },
  actor: Actor,
  command: ChooseMyTaskCommand,
): Promise<Choice> {
  assertChild(actor);
  return chooseTaskUseCase(deps, { childId: actor.id, ...command });
}

export type ReorderDirection = 'up' | 'down';

export interface ReorderMyTaskCommand {
  readonly taskId: string;
  readonly direction: ReorderDirection;
}

export interface ReorderMyTaskDeps {
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
  readonly clock: Clock;
}

const byPosition = (a: Task, b: Task) => a.position - b.position || a.id.localeCompare(b.id);

/**
 * Sobe ou desce uma Tarefa um lugar no período, entre as que aparecem hoje no "Meu dia" (subir e descer em
 * vez de arrastar, para funcionar com leitor de tela e toque simples). Tarefas do período que não acontecem
 * hoje mantêm o lugar relativo. Com horário, nem a Tarefa nem o vizinho saem do lugar (CA-001-20).
 */
export async function reorderMyTaskUseCase(deps: ReorderMyTaskDeps, actor: Actor, command: ReorderMyTaskCommand): Promise<Task[]> {
  assertChild(actor);
  const today = getToday(deps.clock);
  const tasks = (await deps.tasks.listByChild(actor.id)).filter((task) => task.familyId === actor.familyId && task.endsFrom === null);
  const moving = tasks.find((task) => task.id === command.taskId);
  if (!moving) throw new DomainError('task.not-found', 'Tarefa não encontrada no seu dia.');
  assertCanReorder(moving, 'crianca');

  const { period } = currentDefinition(moving);
  const inPeriod = tasks.filter((task) => currentDefinition(task).period === period).sort(byPosition);
  const choices = await deps.choices.listByChild(actor.id, today, today);
  const visibleIds = new Set(planOccurrences(inPeriod, choices, today, today).map((planned) => planned.taskId));
  const visible = inPeriod.filter((task) => visibleIds.has(task.id));

  const index = visible.findIndex((task) => task.id === moving.id);
  if (index === -1) throw new DomainError('task.not-found', 'Esta tarefa não está no seu dia de hoje.');
  const neighbor = visible[command.direction === 'up' ? index - 1 : index + 1];
  if (!neighbor) {
    throw new DomainError(
      'task.position-invalid',
      command.direction === 'up' ? 'Esta tarefa já é a primeira do período.' : 'Esta tarefa já é a última do período.',
    );
  }
  if (currentDefinition(neighbor).schedule !== null) {
    throw new DomainError('task.reorder-scheduled', 'Tarefas com horário ficam fixas na linha do tempo.');
  }
  return reorderTasksUseCase(deps, {
    familyId: actor.familyId,
    childId: actor.id,
    period,
    taskId: moving.id,
    toIndex: inPeriod.indexOf(neighbor),
    role: 'crianca',
  });
}
