import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import type { Choice } from '../../../domain/task/entities/choice.ts';

export interface ChoiceRepository {
  save(choice: Choice): Promise<void>;
  findById(id: string): Promise<Choice | null>;
  listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<Choice[]>;
}
