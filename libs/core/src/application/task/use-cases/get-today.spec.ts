import { FixedClock } from '../../../adapters/in-memory/fixed-clock.ts';
import { getToday } from './get-today.ts';

describe('getToday', () => {
  it('CA-002-13: às 23h50 em São Paulo o dia avaliado é o de São Paulo, qualquer que seja o fuso do aparelho', () => {
    // 23h50 de 17/12 em São Paulo; em Lisboa (UTC) já são 02h50 de 18/12.
    expect(getToday(new FixedClock(new Date('2026-12-17T23:50:00-03:00')))).toBe('2026-12-17');
    expect(getToday(new FixedClock(new Date('2026-12-18T02:50:00+00:00')))).toBe('2026-12-17');
  });
});
