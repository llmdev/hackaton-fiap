import type { OccurrenceRepository } from '../../application/occurrence/ports/occurrence-repository.ts';
import type { Occurrence } from '../../domain/occurrence/entities/occurrence.ts';
import type { CalendarDate } from '../../domain/shared/calendar-date.ts';

export class InMemoryOccurrenceRepository implements OccurrenceRepository {
  private readonly occurrences = new Map<string, Occurrence>();

  async create(occurrence: Occurrence): Promise<void> {
    if (!this.occurrences.has(occurrence.id)) this.occurrences.set(occurrence.id, occurrence);
  }

  async save(occurrence: Occurrence): Promise<void> {
    this.occurrences.set(occurrence.id, occurrence);
  }

  async findById(id: string): Promise<Occurrence | null> {
    return this.occurrences.get(id) ?? null;
  }

  async listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<Occurrence[]> {
    const all = [...this.occurrences.values()];
    return all.filter((occurrence) => occurrence.childId === childId && occurrence.date >= from && occurrence.date <= to);
  }

  async listAwaitingConfirmation(familyId: string): Promise<Occurrence[]> {
    const all = [...this.occurrences.values()];
    return all.filter((occurrence) => occurrence.familyId === familyId && occurrence.status === 'awaiting-confirmation');
  }
}
