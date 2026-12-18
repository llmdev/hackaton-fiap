import { type CalendarDate, type Weekday, weekdayOf } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';

/** Recorrência de uma Tarefa: data única, todo dia ou dias da semana escolhidos. Mensal fica fora do MVP. */
export type Recurrence =
  | { readonly kind: 'once'; readonly date: CalendarDate }
  | { readonly kind: 'daily' }
  | { readonly kind: 'weekly'; readonly weekdays: readonly Weekday[] };

export function validateRecurrence(recurrence: Recurrence): Recurrence {
  if (recurrence.kind !== 'weekly') return recurrence;
  const weekdays = [...new Set(recurrence.weekdays)].sort((a, b) => a - b);
  if (weekdays.length === 0 || weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
    throw new DomainError('task.recurrence-invalid', 'Escolha pelo menos um dia da semana válido.');
  }
  return { kind: 'weekly', weekdays };
}

export function occursOn(recurrence: Recurrence, date: CalendarDate): boolean {
  switch (recurrence.kind) {
    case 'once':
      return recurrence.date === date;
    case 'daily':
      return true;
    case 'weekly':
      return recurrence.weekdays.includes(weekdayOf(date));
  }
}
