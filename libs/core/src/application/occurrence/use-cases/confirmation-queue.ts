import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import type { Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Skill } from '../../../domain/task/entities/skill.ts';
import { currentDefinition, revisionOn, type Task } from '../../../domain/task/entities/task.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { TaskRepository } from '../../task/ports/task-repository.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';
import { type ConfirmOccurrenceDeps, confirmOccurrenceUseCase } from './confirm-occurrence.ts';

/** Quantas Ocorrências um Responsável confirma de uma vez na fila. */
export const CONFIRM_MANY_LIMIT = 50;

/** Uma linha da fila de confirmação: a Ocorrência com o que a Tarefa dizia naquele dia. */
export interface ConfirmationQueueItem {
  readonly occurrenceId: string;
  readonly childId: string;
  /** Apelido da Criança, para a fila mostrar de quem é cada tarefa. */
  readonly childNickname: string;
  readonly taskId: string;
  readonly date: CalendarDate;
  readonly title: string;
  readonly icon: string;
  readonly steps: readonly string[];
  readonly skill: Skill;
  readonly seeds: number;
  /** O ciclo de conclusão que aguarda decisão (muda a cada nova conclusão depois de uma revisão). */
  readonly attempt: number;
  /** Quando a criança concluiu e a Ocorrência entrou na fila. */
  readonly submittedAt: Date;
}

export interface ListConfirmationQueueCommand {
  readonly actor: Actor;
}

export interface ListConfirmationQueueDeps {
  readonly occurrences: OccurrenceRepository;
  readonly tasks: TaskRepository;
  readonly children: ChildRepository;
}

function submittedAt(occurrence: Occurrence): Date {
  const submissions = occurrence.history.filter((event) => event.kind === 'submitted-for-confirmation');
  return submissions.at(-1)?.at ?? new Date(0);
}

function toItem(occurrence: Occurrence, task: Task, childNickname: string): ConfirmationQueueItem {
  // A definição que valia no dia da Ocorrência: editar a Tarefa depois não muda o que a criança fez.
  const definition = revisionOn(task, occurrence.date) ?? currentDefinition(task);
  return {
    occurrenceId: occurrence.id,
    childId: occurrence.childId,
    childNickname,
    taskId: occurrence.taskId,
    date: occurrence.date,
    title: definition.title,
    icon: definition.icon,
    steps: definition.steps,
    skill: occurrence.skill,
    seeds: occurrence.seeds,
    attempt: occurrence.attempt,
    submittedAt: submittedAt(occurrence),
  };
}

/**
 * Fila de confirmação do Responsável: as Ocorrências da própria Família Aguardando confirmação,
 * da conclusão mais antiga para a mais recente. Só Responsável; a Criança é recusada.
 */
export async function listConfirmationQueueUseCase(
  deps: ListConfirmationQueueDeps,
  command: ListConfirmationQueueCommand,
): Promise<ConfirmationQueueItem[]> {
  const { actor } = command;
  assertGuardianOfFamily(actor, actor.familyId);
  const awaiting = await deps.occurrences.listAwaitingConfirmation(actor.familyId);
  const nicknames = new Map((await deps.children.listByFamily(actor.familyId)).map((child) => [child.id, child.nickname]));
  const tasks = new Map<string, Task | null>();
  const items: ConfirmationQueueItem[] = [];
  for (const occurrence of awaiting) {
    if (occurrence.familyId !== actor.familyId) continue;
    if (!tasks.has(occurrence.taskId)) tasks.set(occurrence.taskId, await deps.tasks.findById(occurrence.taskId));
    const task = tasks.get(occurrence.taskId);
    const nickname = nicknames.get(occurrence.childId);
    if (!task || task.familyId !== actor.familyId || nickname === undefined) continue;
    items.push(toItem(occurrence, task, nickname));
  }
  return items.sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime() || a.occurrenceId.localeCompare(b.occurrenceId));
}

export interface ConfirmManyOccurrencesCommand {
  readonly actor: Actor;
  readonly occurrenceIds: readonly string[];
}

/**
 * Resultado de cada item do lote. `confirmed`: a Ocorrência está Confirmada (por esta chamada ou por
 * outro Responsável ao mesmo tempo, creditando uma vez). `rejected`: não deu para confirmar, com o código
 * da regra (ex.: outro Responsável já pediu revisão, ou a Ocorrência não existe nesta Família).
 */
export type ConfirmManyItemResult =
  | { readonly occurrenceId: string; readonly outcome: 'confirmed'; readonly occurrence: Occurrence }
  | { readonly occurrenceId: string; readonly outcome: 'rejected'; readonly code: string; readonly message: string };

/**
 * Confirmar em lote na fila: cada item passa pela confirmação individual, com a própria chave de
 * idempotência, e um item recusado não impede os outros. Ids repetidos contam uma vez.
 */
export async function confirmManyOccurrencesUseCase(
  deps: ConfirmOccurrenceDeps,
  command: ConfirmManyOccurrencesCommand,
): Promise<ConfirmManyItemResult[]> {
  const { actor } = command;
  assertGuardianOfFamily(actor, actor.familyId);
  const occurrenceIds = [...new Set(command.occurrenceIds)];
  if (occurrenceIds.length === 0 || occurrenceIds.length > CONFIRM_MANY_LIMIT) {
    throw new DomainError('occurrence.batch-size-invalid', `Escolha de 1 a ${CONFIRM_MANY_LIMIT} tarefas para confirmar.`);
  }
  const results: ConfirmManyItemResult[] = [];
  // Um item por vez: cada confirmação abre a própria transação no adaptador, sem disputar conexões.
  for (const occurrenceId of occurrenceIds) {
    results.push(await confirmOne(deps, actor, occurrenceId));
  }
  return results;
}

async function confirmOne(deps: ConfirmOccurrenceDeps, actor: Actor, occurrenceId: string): Promise<ConfirmManyItemResult> {
  try {
    const occurrence = await confirmOccurrenceUseCase(deps, { actor, occurrenceId });
    if (occurrence.status === 'confirmed') return { occurrenceId, outcome: 'confirmed', occurrence };
    return {
      occurrenceId,
      outcome: 'rejected',
      code: 'occurrence.already-decided',
      message: 'Outro Responsável já decidiu sobre esta tarefa.',
    };
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    return { occurrenceId, outcome: 'rejected', code: error.code, message: error.message };
  }
}
