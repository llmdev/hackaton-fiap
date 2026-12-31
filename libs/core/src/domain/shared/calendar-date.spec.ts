import { DomainError } from './domain-error.ts';
import { addDays, calendarDate, datesBetween, toSaoPauloDate, toSaoPauloTime, weekdayOf, weekStartOf } from './calendar-date.ts';

describe('CalendarDate', () => {
  it('CA-002-13: às 23h50 em São Paulo vale a data de São Paulo, mesmo que em UTC já seja o dia seguinte', () => {
    // 23h50 de 17/12 em São Paulo (UTC-3) é 02h50 de 18/12 em UTC.
    expect(toSaoPauloDate(new Date('2026-12-18T02:50:00Z'))).toBe('2026-12-17');
  });

  it('CA-002-13: o resultado não depende do fuso do aparelho, só do instante', () => {
    // O mesmo instante escrito com outro fuso (Tóquio, UTC+9) dá a mesma data de São Paulo.
    expect(toSaoPauloDate(new Date('2026-12-18T11:50:00+09:00'))).toBe('2026-12-17');
    // Um minuto depois da meia-noite em São Paulo já é o dia seguinte.
    expect(toSaoPauloDate(new Date('2026-12-18T03:01:00Z'))).toBe('2026-12-18');
  });

  it('aceita só datas reais no formato AAAA-MM-DD', () => {
    expect(calendarDate('2026-02-28')).toBe('2026-02-28');
    for (const invalid of ['2026-02-30', '2026-13-01', '17/12/2026', '2026-1-1']) {
      expect(() => calendarDate(invalid)).toThrow(DomainError);
    }
  });

  it('soma dias atravessando mês e ano', () => {
    expect(addDays(calendarDate('2026-12-31'), 1)).toBe('2027-01-01');
    expect(addDays(calendarDate('2026-03-01'), -1)).toBe('2026-02-28');
  });

  it('dá o dia da semana com 0 = domingo', () => {
    expect(weekdayOf(calendarDate('2026-12-13'))).toBe(0);
    expect(weekdayOf(calendarDate('2026-12-14'))).toBe(1);
    expect(weekdayOf(calendarDate('2026-12-19'))).toBe(6);
  });

  it('a semana vai de segunda a domingo: qualquer dia dela dá a mesma segunda', () => {
    expect(weekStartOf(calendarDate('2026-12-14'))).toBe('2026-12-14');
    expect(weekStartOf(calendarDate('2026-12-17'))).toBe('2026-12-14');
    expect(weekStartOf(calendarDate('2026-12-20'))).toBe('2026-12-14');
    // Atravessa o ano: a semana do dia 1º de janeiro de 2027 (sexta) começa em 28/12/2026.
    expect(weekStartOf(calendarDate('2027-01-01'))).toBe('2026-12-28');
  });

  it('lista os dias de um intervalo, inclusive as pontas', () => {
    expect(datesBetween(calendarDate('2026-12-30'), calendarDate('2027-01-01'))).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ]);
    expect(datesBetween(calendarDate('2026-12-02'), calendarDate('2026-12-01'))).toEqual([]);
  });
});

describe('toSaoPauloTime', () => {
  it('dá a hora de São Paulo em HH:MM, qualquer que seja o fuso do instante', () => {
    expect(toSaoPauloTime(new Date('2026-12-17T10:05:00Z'))).toBe('07:05');
    expect(toSaoPauloTime(new Date('2026-12-18T02:30:00Z'))).toBe('23:30');
    expect(toSaoPauloTime(new Date('2026-12-18T03:00:00Z'))).toBe('00:00');
  });
});
