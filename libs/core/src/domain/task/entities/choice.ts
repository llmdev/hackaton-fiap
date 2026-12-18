import type { CalendarDate } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';
import type { Period } from './task.ts';

/**
 * Escolha: 2 ou 3 Tarefas que o responsável oferece para um dia e período.
 * A criança escolhe uma, que vira Ocorrência normal; as outras somem daquele dia, sem virar Não realizada.
 */
export interface Choice {
  readonly id: string;
  readonly childId: string;
  readonly date: CalendarDate;
  readonly period: Period;
  readonly taskIds: readonly string[];
  readonly chosenTaskId: string | null;
}

export interface CreateChoiceParams {
  readonly id: string;
  readonly childId: string;
  readonly date: CalendarDate;
  readonly period: Period;
  readonly taskIds: readonly string[];
}

export function createChoice({ id, childId, date, period, taskIds }: CreateChoiceParams): Choice {
  if (new Set(taskIds).size !== taskIds.length) {
    throw new DomainError('choice.duplicate-task', 'A mesma tarefa aparece duas vezes na escolha.');
  }
  if (taskIds.length < 2 || taskIds.length > 3) {
    throw new DomainError('choice.size-invalid', 'Uma escolha oferece 2 ou 3 tarefas.');
  }
  return { id, childId, date, period, taskIds: [...taskIds], chosenTaskId: null };
}

/** A criança escolhe uma Tarefa. Escolher de novo a mesma não muda nada; trocar a escolha é recusado. */
export function chooseTask(choice: Choice, taskId: string): Choice {
  if (!choice.taskIds.includes(taskId)) {
    throw new DomainError('choice.task-not-offered', 'Esta tarefa não faz parte da escolha.');
  }
  if (choice.chosenTaskId === taskId) return choice;
  if (choice.chosenTaskId !== null) {
    throw new DomainError('choice.already-chosen', 'A escolha deste período já foi feita.');
  }
  return { ...choice, chosenTaskId: taskId };
}

/** Tarefas da Escolha que não viram Ocorrência no dia: todas enquanto não há escolha, depois as não escolhidas. */
export function hiddenTaskIds(choice: Choice): readonly string[] {
  return choice.taskIds.filter((taskId) => taskId !== choice.chosenTaskId);
}
