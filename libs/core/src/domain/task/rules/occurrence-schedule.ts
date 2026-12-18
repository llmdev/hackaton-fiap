import { type CalendarDate, datesBetween } from '../../shared/calendar-date.ts';
import { type Choice, hiddenTaskIds } from '../entities/choice.ts';
import { occursOn } from '../entities/recurrence.ts';
import { PERIODS, revisionOn, type Task, type TaskRevision } from '../entities/task.ts';

/**
 * Uma Ocorrência prevista: a Tarefa acontece neste dia, com a definição que valia nele.
 * O estado da Ocorrência (Pendente, Em andamento…) é de outra parte do core.
 */
export interface PlannedOccurrence {
  readonly taskId: string;
  readonly childId: string;
  readonly date: CalendarDate;
  readonly position: number;
  readonly definition: TaskRevision;
}

function choiceKey(childId: string, date: CalendarDate, taskId: string): string {
  return `${childId}|${date}|${taskId}`;
}

/** Gera as Ocorrências de um período a partir da recorrência de cada Tarefa, respeitando as Escolhas. */
export function planOccurrences(
  tasks: readonly Task[],
  choices: readonly Choice[],
  from: CalendarDate,
  to: CalendarDate,
): PlannedOccurrence[] {
  const hidden = new Set(
    choices.flatMap((choice) => hiddenTaskIds(choice).map((taskId) => choiceKey(choice.childId, choice.date, taskId))),
  );
  const planned: PlannedOccurrence[] = [];
  for (const date of datesBetween(from, to)) {
    for (const task of tasks) {
      const definition = revisionOn(task, date);
      if (!definition || !occursOn(definition.recurrence, date)) continue;
      if (hidden.has(choiceKey(task.childId, date, task.id))) continue;
      planned.push({ taskId: task.id, childId: task.childId, date, position: task.position, definition });
    }
  }
  return planned.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      PERIODS.indexOf(a.definition.period) - PERIODS.indexOf(b.definition.period) ||
      a.position - b.position,
  );
}
