import { type CalendarDate, toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import type { Clock } from '../../ports/clock.ts';

/** A data de hoje em America/Sao_Paulo, qualquer que seja o fuso do servidor ou do aparelho. */
export function getToday(clock: Clock): CalendarDate {
  return toSaoPauloDate(clock.now());
}
