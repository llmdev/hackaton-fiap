import { closeOccurrenceDay, type Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import { type CalendarDate, toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import { planOccurrences } from '../../../domain/task/rules/occurrence-schedule.ts';
import type { Clock } from '../../ports/clock.ts';
import type { ChoiceRepository } from '../../task/ports/choice-repository.ts';
import type { TaskRepository } from '../../task/ports/task-repository.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';
import { findOrOpenOccurrence } from './find-occurrence.ts';

export interface CloseDayCommand {
  readonly familyId: string;
  readonly childId: string;
  readonly date: CalendarDate;
}

/** Sem Livro de Sementes nem níveis: o encerramento do dia não tem como mexer em saldo ou nível. */
export interface CloseDayDeps {
  readonly occurrences: OccurrenceRepository;
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
  readonly clock: Clock;
}

/**
 * Encerra um dia que já terminou (em America/Sao_Paulo) para uma criança: toda Ocorrência do dia que não
 * foi concluída vira Não realizada e fica no histórico, sem tirar nada. Rodar de novo não muda nada.
 */
export async function closeDayUseCase(deps: CloseDayDeps, command: CloseDayCommand): Promise<Occurrence[]> {
  const { familyId, childId, date } = command;
  const now = deps.clock.now();
  if (date >= toSaoPauloDate(now)) {
    throw new DomainError('occurrence.day-not-over', 'Só dá para encerrar um dia que já terminou.');
  }
  const tasks = (await deps.tasks.listByChild(childId)).filter((task) => task.familyId === familyId);
  const choices = await deps.choices.listByChild(childId, date, date);
  const closed: Occurrence[] = [];
  for (const planned of planOccurrences(tasks, choices, date, date)) {
    const current = await findOrOpenOccurrence(deps, { familyId, childId, taskId: planned.taskId, date });
    const next = closeOccurrenceDay(current, now);
    if (next !== current) await deps.occurrences.save(next);
    closed.push(next);
  }
  return closed;
}
