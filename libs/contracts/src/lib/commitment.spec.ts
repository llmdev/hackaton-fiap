import {
  commitmentAgendaQuerySchema,
  commitmentAgendaSchema,
  commitmentInputSchema,
  commitmentSchema,
} from './commitment.ts';

const exam = {
  type: 'exam',
  title: ' Prova de Matemática ',
  note: ' Capítulos 3 e 4 ',
  date: '2027-01-08',
  period: 'afternoon',
  time: { start: '14:00', end: null },
  audience: { kind: 'children', childIds: ['ana'] },
};

function messages(input: unknown): Record<string, string> {
  const result = commitmentInputSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]));
}

describe('schemas de Compromisso', () => {
  it('CA-003-01: aceita uma Prova da Ana às 14:00 na tarde, limpando os espaços', () => {
    expect(commitmentInputSchema.parse(exam)).toEqual({
      ...exam,
      title: 'Prova de Matemática',
      note: 'Capítulos 3 e 4',
    });
  });

  it('CA-003-04: aceita a repetição semanal com e sem término, e o Evento da Família toda', () => {
    const weekly = { kind: 'weekly', weekdays: [2], until: '2027-03-31' };
    expect(commitmentInputSchema.parse({ ...exam, type: 'event', repeat: weekly, audience: { kind: 'family' } })).toMatchObject({
      repeat: weekly,
      audience: { kind: 'family' },
    });
    expect(commitmentInputSchema.parse({ ...exam, repeat: { ...weekly, until: null } }).repeat).toEqual({ ...weekly, until: null });
  });

  it('CA-003-02: recusa título vazio, longo, observação longa, tipo fora da lista, data e horário malformados e sem período', () => {
    expect(
      messages({
        ...exam,
        title: '   ',
        note: 'a'.repeat(281),
        type: 'homework',
        date: '08/01/2027',
        period: undefined,
        time: { start: '2pm', end: null },
      }),
    ).toEqual({
      title: 'Dê um título para o compromisso.',
      note: 'Use até 280 caracteres na observação.',
      type: 'Escolha Prova, Entrega ou Evento.',
      date: 'Escolha a data.',
      period: 'Escolha manhã, tarde ou noite.',
      'time.start': 'Use o formato HH:MM.',
    });
    expect(messages({ ...exam, title: 'a'.repeat(81) })).toEqual({ title: 'Use até 80 caracteres no título.' });
    expect(messages({ ...exam, audience: { kind: 'children', childIds: [] } })).toEqual({
      'audience.childIds': 'Escolha a Família toda ou pelo menos uma criança.',
    });
    expect(messages({ ...exam, repeat: { kind: 'weekly', weekdays: [], until: null } })).toEqual({
      'repeat.weekdays': 'Escolha pelo menos um dia da semana.',
    });
  });

  it('o Compromisso devolvido pela API e a agenda com itens de `kind` "commitment"', () => {
    const dto = { ...commitmentInputSchema.parse(exam), id: 'c1', repeat: { kind: 'once' } };
    expect(commitmentSchema.parse(dto)).toEqual(dto);
    expect(commitmentAgendaSchema.parse({ items: [{ kind: 'commitment', date: '2027-01-08', commitment: dto }] }).items).toHaveLength(1);
    expect(commitmentAgendaSchema.safeParse({ items: [{ kind: 'occurrence', date: '2027-01-08', commitment: dto }] }).success).toBe(false);
  });

  it('a consulta da agenda pede criança e intervalo de datas', () => {
    expect(commitmentAgendaQuerySchema.parse({ childId: 'ana', from: '2027-01-04', to: '2027-01-10' })).toEqual({
      childId: 'ana',
      from: '2027-01-04',
      to: '2027-01-10',
    });
    expect(commitmentAgendaQuerySchema.safeParse({ childId: '', from: '2027-01-04', to: 'x' }).success).toBe(false);
  });
});
