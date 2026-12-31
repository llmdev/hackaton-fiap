import { weeklyDashboardQuerySchema, weeklyDashboardResponseSchema } from './weekly-dashboard.ts';

const item = {
  occurrenceId: 't1@2026-12-17',
  taskId: 't1',
  period: 'morning',
  position: 0,
  title: 'Arrumar a cama',
  icon: 'casa',
  skill: 'home',
  seeds: 2,
  steps: [],
  schedule: null,
  timing: { kind: 'none' },
  status: 'awaiting-confirmation',
  late: false,
  canReorder: false,
  reviewComment: null,
};

const progress = { done: 0, awaiting: 0, total: 0 };
const periods = (items: unknown[] = []) => [
  { period: 'morning', items },
  { period: 'afternoon', items: [] },
  { period: 'evening', items: [] },
];
const day = (date: string) => ({ date, isToday: false, progress, periods: periods() });
const dates = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];

const dashboard = {
  childId: 'ana',
  today: '2026-12-17',
  currentTime: '12:00',
  currentPeriod: 'afternoon',
  weekStart: '2026-12-14',
  weekEnd: '2026-12-20',
  days: dates.map((date) =>
    date === '2026-12-17'
      ? {
          ...day(date),
          isToday: true,
          progress: { done: 0, awaiting: 1, total: 1 },
          periods: periods([item]),
          agenda: [
            { id: 'c1', date, type: 'exam', title: 'Prova de Matemática', period: 'afternoon', time: { start: '13:00', end: null } },
          ],
        }
      : day(date),
  ),
  week: { done: 0, awaiting: 1, total: 1 },
  waiting: [
    {
      occurrenceId: 't1@2026-12-17',
      taskId: 't1',
      date: '2026-12-17',
      period: 'morning',
      title: 'Arrumar a cama',
      icon: 'casa',
      skill: 'home',
      seeds: 2,
      since: '2026-12-17T12:00:00.000Z',
    },
  ],
  focus: { blocksDoneToday: 2 },
  family: [
    {
      childId: 'ana',
      nickname: 'Ana',
      avatarTone: 'manha',
      hasPhoto: false,
      today: { done: 0, awaiting: 1, total: 1 },
      waiting: 1,
      focusBlocksToday: 2,
    },
  ],
};

describe('schemas do painel semanal', () => {
  it('aceita a semana com dias, agenda, "Esperando você", foco e visão da família', () => {
    expect(weeklyDashboardResponseSchema.parse(dashboard)).toEqual(dashboard);
  });

  it('aceita o dia sem o campo agenda, enquanto a agenda escolar não está ligada', () => {
    const days = dates.map(day);
    expect(weeklyDashboardResponseSchema.safeParse({ ...dashboard, days }).success).toBe(true);
  });

  it('recusa semana sem 7 dias, dia sem os 3 períodos, tipo de Compromisso desconhecido e progresso negativo', () => {
    expect(weeklyDashboardResponseSchema.safeParse({ ...dashboard, days: dates.slice(0, 6).map(day) }).success).toBe(false);
    const twoPeriods = dates.map((date) => ({ ...day(date), periods: periods().slice(0, 2) }));
    expect(weeklyDashboardResponseSchema.safeParse({ ...dashboard, days: twoPeriods }).success).toBe(false);
    const badAgenda = dates.map((date) => ({
      ...day(date),
      agenda: [{ id: 'c1', date, type: 'party', title: 'Festa', period: 'evening', time: null }],
    }));
    expect(weeklyDashboardResponseSchema.safeParse({ ...dashboard, days: badAgenda }).success).toBe(false);
    expect(weeklyDashboardResponseSchema.safeParse({ ...dashboard, week: { done: -1, awaiting: 0, total: 0 } }).success).toBe(false);
  });

  it('a consulta pede a criança e aceita um dia da semana opcional', () => {
    expect(weeklyDashboardQuerySchema.parse({ childId: 'ana' })).toEqual({ childId: 'ana' });
    expect(weeklyDashboardQuerySchema.parse({ childId: 'ana', week: '2026-12-23' })).toEqual({ childId: 'ana', week: '2026-12-23' });
    expect(weeklyDashboardQuerySchema.safeParse({ childId: '' }).success).toBe(false);
    expect(weeklyDashboardQuerySchema.safeParse({ childId: 'ana', week: '23/12/2026' }).success).toBe(false);
  });
});
