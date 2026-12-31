import { chooseMyTaskSchema, myDayResponseSchema, reorderMyTaskSchema } from './my-day.ts';

const item = {
  occurrenceId: 't1@2027-01-04',
  taskId: 't1',
  period: 'morning',
  position: 0,
  title: 'Arrumar a mochila',
  icon: 'escola',
  skill: 'organization',
  seeds: 3,
  steps: ['Tire tudo da mochila'],
  schedule: { start: '07:30', end: '07:45' },
  timing: { kind: 'none' },
  status: 'pending',
  late: false,
  canReorder: false,
  reviewComment: null,
};

const option = (taskId: string) => ({ taskId, title: taskId, icon: 'play', skill: 'movement', seeds: 2 });

describe('schemas do Meu dia', () => {
  it('aceita o dia com itens, destaque, Escolha pendente e saldo', () => {
    const day = {
      date: '2027-01-04',
      currentPeriod: 'morning',
      items: [item],
      featuredOccurrenceId: 't1@2027-01-04',
      pendingChoices: [{ choiceId: 'c1', period: 'afternoon', options: [option('a'), option('b')] }],
      seedBalance: 12,
    };
    expect(myDayResponseSchema.parse(day)).toEqual(day);
  });

  it('recusa estado desconhecido, Escolha com uma opção só e saldo negativo', () => {
    const base = { date: '2027-01-04', currentPeriod: 'evening', items: [], featuredOccurrenceId: null, pendingChoices: [], seedBalance: 0 };
    expect(myDayResponseSchema.safeParse({ ...base, items: [{ ...item, status: 'late' }] }).success).toBe(false);
    expect(myDayResponseSchema.safeParse({ ...base, pendingChoices: [{ choiceId: 'c1', period: 'afternoon', options: [option('a')] }] }).success).toBe(false);
    expect(myDayResponseSchema.safeParse({ ...base, seedBalance: -1 }).success).toBe(false);
  });

  it('escolher pede a Tarefa; mudar a ordem pede a direção', () => {
    expect(chooseMyTaskSchema.safeParse({ taskId: '' }).error?.issues[0]?.message).toBe('Escolha uma das tarefas.');
    expect(reorderMyTaskSchema.parse({ taskId: 't1', direction: 'up' })).toEqual({ taskId: 't1', direction: 'up' });
    expect(reorderMyTaskSchema.safeParse({ taskId: 't1', direction: 'left' }).success).toBe(false);
  });
});
