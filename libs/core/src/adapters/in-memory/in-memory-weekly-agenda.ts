import type { AgendaEntry, WeeklyAgenda } from '../../application/occurrence/ports/weekly-agenda.ts';
import type { CalendarDate } from '../../domain/shared/calendar-date.ts';
import { PERIODS } from '../../domain/task/entities/task.ts';

/** Um Compromisso já expandido para uma data, da Família e da criança que o veem. */
export interface StoredAgendaEntry {
  readonly familyId: string;
  readonly childId: string;
  readonly entry: AgendaEntry;
}

/** Agenda em memória para o painel semanal, até a agenda escolar (#24) ganhar o adaptador de verdade. */
export class InMemoryWeeklyAgenda implements WeeklyAgenda {
  constructor(private readonly entries: readonly StoredAgendaEntry[] = []) {}

  async listForChild(familyId: string, childId: string, from: CalendarDate, to: CalendarDate): Promise<AgendaEntry[]> {
    return this.entries
      .filter((item) => item.familyId === familyId && item.childId === childId && item.entry.date >= from && item.entry.date <= to)
      .map((item) => item.entry)
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          PERIODS.indexOf(a.period) - PERIODS.indexOf(b.period) ||
          (a.time?.start ?? '').localeCompare(b.time?.start ?? ''),
      );
  }
}
