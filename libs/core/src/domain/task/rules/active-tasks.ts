import type { CalendarDate } from '../../shared/calendar-date.ts';
import { currentDefinition, PERIODS, type Task } from '../entities/task.ts';

/** A Tarefa ainda vai acontecer: não foi excluída e, se é de data única, a data não passou. */
export function isTaskActive(task: Task, today: CalendarDate): boolean {
  if (task.endsFrom !== null) return false;
  const { recurrence } = currentDefinition(task);
  return recurrence.kind !== 'once' || recurrence.date >= today;
}

/**
 * Tarefas que o Responsável ainda gerencia, na ordem em que aparecem no dia da criança:
 * manhã, tarde e noite, e dentro do período pela posição.
 */
export function activeTasks(tasks: readonly Task[], today: CalendarDate): Task[] {
  return tasks
    .filter((task) => isTaskActive(task, today))
    .sort(
      (a, b) =>
        PERIODS.indexOf(currentDefinition(a).period) - PERIODS.indexOf(currentDefinition(b).period) ||
        a.position - b.position ||
        a.id.localeCompare(b.id),
    );
}
