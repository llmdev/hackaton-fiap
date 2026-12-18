import { addDays, type CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import { planOccurrences, type PlannedOccurrence } from '../../../domain/task/rules/occurrence-schedule.ts';
import type { ChoiceRepository } from '../ports/choice-repository.ts';
import type { TaskRepository } from '../ports/task-repository.ts';

/** Maior intervalo consultado de uma vez, para a geração ficar barata (um mês e pouco). */
export const MAX_OCCURRENCE_RANGE_DAYS = 62;

export interface ListOccurrencesQuery {
  readonly familyId: string;
  readonly childId: string;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export interface ListOccurrencesDeps {
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
}

export async function listOccurrencesUseCase(deps: ListOccurrencesDeps, query: ListOccurrencesQuery): Promise<PlannedOccurrence[]> {
  const { familyId, childId, from, to } = query;
  if (from > to || addDays(from, MAX_OCCURRENCE_RANGE_DAYS - 1) < to) {
    throw new DomainError(
      'occurrence.range-invalid',
      `O intervalo precisa começar antes de terminar e ter no máximo ${MAX_OCCURRENCE_RANGE_DAYS} dias.`,
    );
  }
  const tasks = (await deps.tasks.listByChild(childId)).filter((task) => task.familyId === familyId);
  const choices = await deps.choices.listByChild(childId, from, to);
  return planOccurrences(tasks, choices, from, to);
}
