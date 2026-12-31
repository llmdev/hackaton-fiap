import { calendarDate, type CalendarDate } from '../../shared/calendar-date.ts';
import {
  chosenChildIds,
  type Commitment,
  commitmentOccursOn,
  type CommitmentInput,
  createCommitment,
  isForChild,
  reviseCommitment,
  withoutChild,
} from './commitment.ts';

const d = (value: string): CalendarDate => calendarDate(value);

const exam = (overrides: Partial<CommitmentInput> = {}): CommitmentInput => ({
  type: 'exam',
  title: 'Prova de Matemática',
  date: d('2027-03-05'),
  period: 'afternoon',
  time: { start: '14:00', end: null },
  audience: { kind: 'children', childIds: ['ana'] },
  ...overrides,
});

const create = (input: CommitmentInput = exam()): Commitment => createCommitment({ id: 'c1', familyId: 'f1', input });

describe('Compromisso', () => {
  it('CA-003-01: uma Prova da Ana às 14:00 na tarde é da Família e só da Ana', () => {
    const commitment = create();
    expect(commitment).toEqual({
      id: 'c1',
      familyId: 'f1',
      type: 'exam',
      title: 'Prova de Matemática',
      note: null,
      date: '2027-03-05',
      repeat: { kind: 'once' },
      period: 'afternoon',
      time: { start: '14:00', end: null },
      audience: { kind: 'children', childIds: ['ana'] },
    });
    expect(isForChild(commitment, 'ana')).toBe(true);
    expect(isForChild(commitment, 'theo')).toBe(false);
    expect(commitmentOccursOn(commitment, d('2027-03-05'))).toBe(true);
    expect(commitmentOccursOn(commitment, d('2027-03-06'))).toBe(false);
  });

  it('limpa espaços do título e da observação, e observação vazia vira nula', () => {
    expect(create(exam({ title: '  Prova  ', note: '  Capítulos 3 e 4 ' }))).toMatchObject({
      title: 'Prova',
      note: 'Capítulos 3 e 4',
    });
    expect(create(exam({ note: '   ' })).note).toBeNull();
  });

  it('aceita data no passado, sem horário e com fim depois do início', () => {
    expect(create(exam({ date: d('2020-01-01'), time: null })).time).toBeNull();
    expect(create(exam({ time: { start: '14:00', end: '15:30' } })).time).toEqual({ start: '14:00', end: '15:30' });
  });

  it.each([
    ['título vazio', exam({ title: '' }), 'commitment.title-required'],
    ['título só com espaços', exam({ title: '   ' }), 'commitment.title-required'],
    ['título com 81 caracteres', exam({ title: 'a'.repeat(81) }), 'commitment.title-too-long'],
    ['observação com 281 caracteres', exam({ note: 'a'.repeat(281) }), 'commitment.note-too-long'],
    ['tipo fora da lista', exam({ type: 'homework' as CommitmentInput['type'] }), 'commitment.type-invalid'],
    ['data inválida', exam({ date: '2027-02-30' as CalendarDate }), 'date.invalid'],
    ['sem período', exam({ period: undefined as unknown as CommitmentInput['period'] }), 'commitment.period-invalid'],
    ['fim antes do início', exam({ time: { start: '14:00', end: '13:00' } }), 'commitment.time-invalid'],
    ['fim igual ao início', exam({ time: { start: '14:00', end: '14:00' } }), 'commitment.time-invalid'],
    ['horário fora do formato', exam({ time: { start: '25:00', end: null } }), 'commitment.time-invalid'],
    ['semanal sem dias', exam({ repeat: { kind: 'weekly', weekdays: [], until: null } }), 'commitment.repeat-invalid'],
    ['término antes da data', exam({ repeat: { kind: 'weekly', weekdays: [2], until: d('2027-03-01') } }), 'commitment.repeat-invalid'],
    ['nenhuma criança escolhida', exam({ audience: { kind: 'children', childIds: [] } }), 'commitment.audience-empty'],
  ])('CA-003-02: recusa %s', (_case, input, code) => {
    expect(() => create(input)).toThrow(expect.objectContaining({ code }));
  });

  it('CA-003-02: aceita título com 80 caracteres e observação com 280', () => {
    expect(() => create(exam({ title: 'a'.repeat(80), note: 'b'.repeat(280) }))).not.toThrow();
  });

  it('CA-003-03: um Evento da Família toda vale para qualquer Criança, inclusive uma cadastrada depois', () => {
    const event = create(exam({ type: 'event', audience: { kind: 'family' } }));
    expect(['ana', 'theo', 'crianca-nova'].every((child) => isForChild(event, child))).toBe(true);
    expect(chosenChildIds(event)).toEqual([]);
  });

  it('CA-003-04: semanal às terças de 1º a 31 de março aparece em todas as terças desse intervalo e em nenhum outro dia', () => {
    const swimming = create(
      exam({ type: 'event', date: d('2027-03-01'), repeat: { kind: 'weekly', weekdays: [2], until: d('2027-03-31') } }),
    );
    const march = Array.from({ length: 31 }, (_, i) => d(`2027-03-${String(i + 1).padStart(2, '0')}`));
    expect(march.filter((date) => commitmentOccursOn(swimming, date))).toEqual([
      '2027-03-02',
      '2027-03-09',
      '2027-03-16',
      '2027-03-23',
      '2027-03-30',
    ]);
    expect(commitmentOccursOn(swimming, d('2027-02-23'))).toBe(false);
    expect(commitmentOccursOn(swimming, d('2027-04-06'))).toBe(false);
  });

  it('CA-003-04: semanal sem data de término continua nas semanas seguintes', () => {
    const swimming = create(exam({ date: d('2027-03-01'), repeat: { kind: 'weekly', weekdays: [2, 2], until: null } }));
    expect(swimming.repeat).toEqual({ kind: 'weekly', weekdays: [2], until: null });
    expect(commitmentOccursOn(swimming, d('2027-12-28'))).toBe(true);
  });

  it('CA-003-05: editar a Criança escolhida tira de quem saiu e põe em quem entrou, em todas as datas', () => {
    const edited = reviseCommitment(create(), { audience: { kind: 'children', childIds: ['theo', 'theo'] } });
    expect(edited.audience).toEqual({ kind: 'children', childIds: ['theo'] });
    expect(isForChild(edited, 'ana')).toBe(false);
    expect(isForChild(edited, 'theo')).toBe(true);
    expect(edited).toMatchObject({ id: 'c1', familyId: 'f1' });
  });

  it('CA-003-02: a edição passa pelas mesmas validações', () => {
    expect(() => reviseCommitment(create(), { title: ' ' })).toThrow(
      expect.objectContaining({ code: 'commitment.title-required' }),
    );
  });

  it('CA-003-10: excluir a Criança apaga o Compromisso só dela, tira ela dos compartilhados e não mexe nos da Família toda', () => {
    const onlyAna = create();
    const anaAndTheo = create(exam({ audience: { kind: 'children', childIds: ['ana', 'theo'] } }));
    const family = create(exam({ audience: { kind: 'family' } }));

    expect(withoutChild(onlyAna, 'ana')).toBeNull();
    expect(withoutChild(anaAndTheo, 'ana')?.audience).toEqual({ kind: 'children', childIds: ['theo'] });
    expect(withoutChild(family, 'ana')).toBe(family);
    expect(withoutChild(onlyAna, 'theo')).toBe(onlyAna);
  });
});
