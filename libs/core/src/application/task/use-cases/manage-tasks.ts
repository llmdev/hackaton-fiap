import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertCanManage, assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Choice } from '../../../domain/task/entities/choice.ts';
import type { Period, Task, TaskChanges, TaskInput } from '../../../domain/task/entities/task.ts';
import { activeTasks } from '../../../domain/task/rules/active-tasks.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ChildDirectory } from '../ports/child-directory.ts';
import type { ChoiceRepository } from '../ports/choice-repository.ts';
import type { TaskRepository } from '../ports/task-repository.ts';
import { createTaskUseCase, type TaskTarget } from './create-task.ts';
import { deleteTaskUseCase } from './delete-task.ts';
import { editTaskUseCase } from './edit-task.ts';
import { findFamilyTask } from './find-family-task.ts';
import { getToday } from './get-today.ts';
import { offerChoiceUseCase } from './offer-choice.ts';

// Casos de uso de Tarefa para as telas do Responsável: recebem o Actor da sessão, conferem a permissão
// (spec 002, RN04) e delegam aos casos de uso que recebem a Família. A Família vem sempre do Actor.

export interface ManageTasksDeps {
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
  readonly children: ChildDirectory;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

export interface CreateFamilyTaskCommand {
  readonly target: TaskTarget;
  readonly task: TaskInput;
}

export interface OfferFamilyChoiceCommand {
  readonly childId: string;
  readonly date: CalendarDate;
  readonly period: Period;
  readonly taskIds: readonly string[];
}

/** Cria a Tarefa para uma Criança, ou uma cópia independente para cada Criança da Família (CA-001-03). */
export async function createFamilyTaskUseCase(deps: ManageTasksDeps, actor: Actor, command: CreateFamilyTaskCommand): Promise<Task[]> {
  assertCanManage(actor, 'task', actor.familyId);
  return createTaskUseCase(deps, { familyId: actor.familyId, ...command });
}

/** Edita a Tarefa: vale a partir de amanhã, e a Ocorrência de hoje fica como estava (CA-001-02). */
export async function editFamilyTaskUseCase(deps: ManageTasksDeps, actor: Actor, taskId: string, changes: TaskChanges): Promise<Task> {
  assertCanManage(actor, 'task', actor.familyId);
  return editTaskUseCase(deps, { familyId: actor.familyId, taskId, changes });
}

/** Exclui a Tarefa: some das telas na hora, encerra as Ocorrências a partir de amanhã e guarda o histórico. */
export async function deleteFamilyTaskUseCase(deps: ManageTasksDeps, actor: Actor, taskId: string): Promise<Task> {
  assertCanManage(actor, 'task', actor.familyId);
  return deleteTaskUseCase(deps, { familyId: actor.familyId, taskId });
}

/** Uma Tarefa da Família, para a tela de edição. A de outra Família é tratada como inexistente. */
export async function findFamilyTaskUseCase(deps: ManageTasksDeps, actor: Actor, taskId: string): Promise<Task> {
  assertGuardianOfFamily(actor, actor.familyId);
  return findFamilyTask(deps.tasks, actor.familyId, taskId);
}

/** Tarefas ativas de uma Criança da Família, na ordem do dia (período e posição). */
export async function listChildTasksUseCase(deps: ManageTasksDeps, actor: Actor, childId: string): Promise<Task[]> {
  assertGuardianOfFamily(actor, actor.familyId);
  const familyChildren = await deps.children.listChildIds(actor.familyId);
  if (!familyChildren.includes(childId)) {
    throw new DomainError('task.child-not-in-family', 'Esta criança não faz parte da família.');
  }
  const tasks = (await deps.tasks.listByChild(childId)).filter((task) => task.familyId === actor.familyId);
  return activeTasks(tasks, getToday(deps.clock));
}

/** Oferece 2 ou 3 Tarefas da Criança num dia e período; ela escolhe uma (CA-001-19). */
export async function offerFamilyChoiceUseCase(deps: ManageTasksDeps, actor: Actor, command: OfferFamilyChoiceCommand): Promise<Choice> {
  assertCanManage(actor, 'task', actor.familyId);
  return offerChoiceUseCase(deps, { familyId: actor.familyId, ...command });
}
