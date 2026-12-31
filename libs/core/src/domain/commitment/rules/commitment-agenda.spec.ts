import { calendarDate, type CalendarDate } from '../../shared/calendar-date.ts';
import { type Commitment, type CommitmentInput, createCommitment } from '../entities/commitment.ts';
import { commitmentsForChild, isCommitmentPast, upcomingCommitments } from './commitment-agenda.ts';

const d = (value: string): CalendarDate => calendarDate(value);
let counter = 0;

function commitment(title: string, overrides: Partial<CommitmentInput> = {}): Commitment {
  counter += 1;
  return createCommitment({
    id: `c${counter}`,
    familyId: 'f1',
    input: {
      type: 'exam',
      title,
      date: d('2026-12-30'),
      period: 'morning',
      audience: { kind: 'family' },
      ...overrides,
    },
  });
}

const titles = (entries: readonly { commitment: Commitment }[]) => entries.map((entry) => entry.commitment.title);

describe('agenda de Compromissos', () => {
  it('CA-003-09: uma Prova só da Ana não aparece na agenda do Theo', () => {
    const exam = commitment('Prova de Ciências', { audience: { kind: 'children', childIds: ['ana'] } });
    expect(titles(commitmentsForChild([exam], 'ana', d('2026-12-30'), d('2026-12-30')))).toEqual(['Prova de Ciências']);
    expect(commitmentsForChild([exam], 'theo', d('2026-12-30'), d('2026-12-30'))).toEqual([]);
  });

  it('CA-003-12: na linha do tempo, os sem horário ficam no topo do período e os com horário seguem a hora', () => {
    const list = [
      commitment('Jantar em família', { type: 'event', period: 'evening', time: { start: '19:00', end: null } }),
      commitment('Prova de Matemática', { period: 'afternoon', time: { start: '14:00', end: null } }),
      commitment('Natação', { type: 'event', period: 'afternoon', time: { start: '13:00', end: '14:00' } }),
      commitment('Entrega da maquete', { type: 'due', period: 'morning' }),
      commitment('Levar autorização', { type: 'due', period: 'afternoon' }),
      commitment('Outro dia', { date: d('2026-12-29') }),
    ];
    expect(titles(commitmentsForChild(list, 'ana', d('2026-12-29'), d('2026-12-30')))).toEqual([
      'Outro dia',
      'Entrega da maquete',
      'Levar autorização',
      'Natação',
      'Prova de Matemática',
      'Jantar em família',
    ]);
  });

  it('CA-003-04: um semanal aparece uma vez em cada dia da semana escolhido no intervalo', () => {
    const swimming = commitment('Natação', { type: 'event', repeat: { kind: 'weekly', weekdays: [2, 4], until: null } });
    const days = commitmentsForChild([swimming], 'ana', d('2026-12-28'), d('2027-01-10')).map((entry) => entry.date);
    expect(days).toEqual(['2026-12-31', '2027-01-05', '2027-01-07']);
  });

  it('CA-003-14: o "Vem aí" mostra só Provas e Entregas dos próximos 3 dias, sem hoje, da mais próxima à mais distante', () => {
    const wednesday = d('2026-12-30');
    const list = [
      commitment('Prova de segunda', { date: d('2027-01-04') }),
      commitment('Prova de Ciências', { date: d('2027-01-02') }),
      commitment('Entrega da maquete', { type: 'due', date: d('2026-12-31') }),
      commitment('Festa da escola', { type: 'event', date: d('2026-12-31') }),
      commitment('Prova de hoje', { date: wednesday }),
    ];
    const upcoming = upcomingCommitments(list, 'ana', wednesday);
    expect(upcoming.map((entry) => [entry.date, entry.commitment.title])).toEqual([
      ['2026-12-31', 'Entrega da maquete'],
      ['2027-01-02', 'Prova de Ciências'],
    ]);
  });

  it('CA-003-14: sem Prova nem Entrega nos próximos 3 dias, o "Vem aí" fica vazio', () => {
    const list = [commitment('Festa', { type: 'event', date: d('2026-12-31') }), commitment('Prova', { date: d('2027-01-05') })];
    expect(upcomingCommitments(list, 'ana', d('2026-12-30'))).toEqual([]);
  });

  it('CA-003-15: fica passado depois do horário (o fim, se houver), e nos dias anteriores; nunca antes', () => {
    const today = d('2026-12-30');
    const at14 = { date: today, commitment: commitment('Prova', { time: { start: '14:00', end: null } }) };
    const until15 = { date: today, commitment: commitment('Natação', { time: { start: '14:00', end: '15:00' } }) };
    const noTime = { date: today, commitment: commitment('Entrega') };

    expect(isCommitmentPast(at14, today, '13:59')).toBe(false);
    expect(isCommitmentPast(at14, today, '14:00')).toBe(true);
    expect(isCommitmentPast(until15, today, '14:30')).toBe(false);
    expect(isCommitmentPast(until15, today, '15:00')).toBe(true);
    expect(isCommitmentPast(noTime, today, '23:59')).toBe(false);
    expect(isCommitmentPast({ ...noTime, date: d('2026-12-29') }, today, '00:00')).toBe(true);
    expect(isCommitmentPast({ ...at14, date: d('2026-12-31') }, today, '23:59')).toBe(false);
  });
});
