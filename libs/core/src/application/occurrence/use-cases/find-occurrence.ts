import { type Occurrence, occurrenceIdOf, openOccurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import { planOccurrences } from '../../../domain/task/rules/occurrence-schedule.ts';
import type { ChoiceRepository } from '../../task/ports/choice-repository.ts';
import type { TaskRepository } from '../../task/ports/task-repository.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';

function notFound(): never {
  throw new DomainError('occurrence.not-found', 'Ocorrência não encontrada.');
}

/** Busca a Ocorrência só dentro da Família: a de outra família é tratada como inexistente. */
export async function findFamilyOccurrence(occurrences: OccurrenceRepository, familyId: string, id: string): Promise<Occurrence> {
  const occurrence = await occurrences.findById(id);
  if (!occurrence || occurrence.familyId !== familyId) notFound();
  return occurrence;
}

export interface FindOrOpenDeps {
  readonly occurrences: OccurrenceRepository;
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
}

export interface OccurrenceAddress {
  readonly familyId: string;
  readonly childId: string;
  readonly taskId: string;
  readonly date: CalendarDate;
}

/**
 * A Ocorrência de uma Tarefa da criança num dia. Se ainda não foi gravada, abre (Pendente) a partir da
 * recorrência da Tarefa e das Escolhas; se a Tarefa não acontece nesse dia, ela não existe.
 */
export async function findOrOpenOccurrence(deps: FindOrOpenDeps, address: OccurrenceAddress): Promise<Occurrence> {
  const { familyId, childId, taskId, date } = address;
  const existing = await deps.occurrences.findById(occurrenceIdOf(taskId, date));
  if (existing) {
    if (existing.familyId !== familyId || existing.childId !== childId) notFound();
    return existing;
  }
  const task = await deps.tasks.findById(taskId);
  if (!task || task.familyId !== familyId || task.childId !== childId) notFound();
  const choices = await deps.choices.listByChild(childId, date, date);
  const [planned] = planOccurrences([task], choices, date, date);
  if (!planned) notFound();
  const opened = openOccurrence(planned, familyId);
  await deps.occurrences.create(opened);
  return (await deps.occurrences.findById(opened.id)) ?? opened;
}
