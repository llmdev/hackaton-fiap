import type { ChoiceRepository } from '../../application/task/ports/choice-repository.ts';
import type { CalendarDate } from '../../domain/shared/calendar-date.ts';
import type { Choice } from '../../domain/task/entities/choice.ts';

export class InMemoryChoiceRepository implements ChoiceRepository {
  private readonly choices = new Map<string, Choice>();

  async save(choice: Choice): Promise<void> {
    this.choices.set(choice.id, choice);
  }

  async findById(id: string): Promise<Choice | null> {
    return this.choices.get(id) ?? null;
  }

  async listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<Choice[]> {
    const all = [...this.choices.values()];
    return all.filter((choice) => choice.childId === childId && choice.date >= from && choice.date <= to);
  }
}
