import { DomainError } from './domain-error.ts';

/**
 * Uma data do calendário, sem hora, no formato AAAA-MM-DD.
 * O "dia" do Rotininha é sempre o de America/Sao_Paulo, para todas as famílias (spec 002).
 */
export type CalendarDate = string & { readonly __brand: 'CalendarDate' };

/** Dia da semana, com 0 = domingo e 6 = sábado. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const REFERENCE_TIME_ZONE = 'America/Sao_Paulo';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function toUtcMidnight(date: CalendarDate): number {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, day);
}

function fromUtcMidnight(ms: number): CalendarDate {
  return new Date(ms).toISOString().slice(0, 10) as CalendarDate;
}

export function calendarDate(value: string): CalendarDate {
  const match = DATE_PATTERN.exec(value);
  if (match) {
    const [, year, month, day] = match.map(Number) as [number, number, number, number];
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day) {
      return value as CalendarDate;
    }
  }
  throw new DomainError('date.invalid', `Data inválida: "${value}". Use o formato AAAA-MM-DD.`);
}

const saoPauloFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: REFERENCE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** A data de São Paulo num instante, qualquer que seja o fuso do aparelho ou do servidor. */
export function toSaoPauloDate(instant: Date): CalendarDate {
  const parts = saoPauloFormatter.formatToParts(instant);
  const part = (type: 'year' | 'month' | 'day'): string => parts.find((p) => p.type === type)?.value ?? '';
  return calendarDate(`${part('year')}-${part('month')}-${part('day')}`);
}

const saoPauloTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: REFERENCE_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** A hora de São Paulo num instante, em "HH:MM" (mesmo formato do horário da Tarefa). */
export function toSaoPauloTime(instant: Date): string {
  const parts = saoPauloTimeFormatter.formatToParts(instant);
  const part = (type: 'hour' | 'minute'): string => parts.find((p) => p.type === type)?.value ?? '00';
  return `${part('hour')}:${part('minute')}`;
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return fromUtcMidnight(toUtcMidnight(date) + days * DAY_IN_MS);
}

export function weekdayOf(date: CalendarDate): Weekday {
  return new Date(toUtcMidnight(date)).getUTCDay() as Weekday;
}

/** Todos os dias de `from` a `to`, inclusive. Vazio se `from` vier depois de `to`. */
export function datesBetween(from: CalendarDate, to: CalendarDate): CalendarDate[] {
  const dates: CalendarDate[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date);
  return dates;
}

/** Dias de uma semana do Rotininha: de segunda a domingo. */
export const WEEK_LENGTH = 7;

/** A segunda-feira da semana (segunda a domingo) que contém a data. */
export function weekStartOf(date: CalendarDate): CalendarDate {
  return addDays(date, -((weekdayOf(date) + 6) % WEEK_LENGTH));
}
