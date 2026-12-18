import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import { createChoice, type Choice } from '../../../domain/task/entities/choice.ts';
import { occursOn } from '../../../domain/task/entities/recurrence.ts';
import { type Period, revisionOn } from '../../../domain/task/entities/task.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import { getToday } from './get-today.ts';
import type { ChoiceRepository } from '../ports/choice-repository.ts';
import type { TaskRepository } from '../ports/task-repository.ts';

export interface OfferChoiceCommand {
  readonly familyId: string;
  readonly childId: string;
  readonly date: CalendarDate;
  readonly period: Period;
  readonly taskIds: readonly string[];
}

export interface OfferChoiceDeps {
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

/** O responsável oferece 2 ou 3 Tarefas da criança que acontecem naquele dia e período. */
export async function offerChoiceUseCase(deps: OfferChoiceDeps, command: OfferChoiceCommand): Promise<Choice> {
  if (command.date < getToday(deps.clock)) {
    throw new DomainError('choice.date-in-past', 'A escolha precisa ser para hoje ou um dia futuro.');
  }
  for (const taskId of command.taskIds) {
    const task = await deps.tasks.findById(taskId);
    const definition = task && revisionOn(task, command.date);
    const available =
      task?.familyId === command.familyId &&
      task.childId === command.childId &&
      definition &&
      definition.period === command.period &&
      occursOn(definition.recurrence, command.date);
    if (!available) {
      throw new DomainError(
        'choice.task-not-available',
        'Só entram na escolha tarefas da criança que acontecem nesse dia e período.',
      );
    }
  }
  const choice = createChoice({ id: deps.ids.next(), ...command });
  await deps.choices.save(choice);
  return choice;
}
