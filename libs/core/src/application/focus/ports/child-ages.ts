import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';

/** Idade da criança em anos num dia, que decide os tamanhos de Bloco de foco. */
export interface ChildAges {
  ageOf(childId: string, today: CalendarDate): Promise<number>;
}
