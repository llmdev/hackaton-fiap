import { calendarDate } from '../../shared/calendar-date.ts';
import { createTask } from '../../task/entities/task.ts';
import { planOccurrences } from '../../task/rules/occurrence-schedule.ts';
import { completeOccurrence, openOccurrence, startOccurrence } from '../entities/occurrence.ts';
import { awaitingSince, groupByPeriod, isDone, progressOf, sumProgress } from './week-view.ts';

const today = calendarDate('2026-12-17');
const kid = { role: 'crianca', id: 'ana' } as const;

describe('regras do painel semanal', () => {
  it('conta como feita só a Tarefa concluída ou confirmada', () => {
    expect(isDone('completed')).toBe(true);
    expect(isDone('confirmed')).toBe(true);
    for (const status of ['pending', 'in-progress', 'paused', 'awaiting-confirmation', 'not-done'] as const) {
      expect(isDone(status)).toBe(false);
    }
  });

  it('o progresso do dia conta feitas, aguardando confirmação e o total', () => {
    const items = [
      { status: 'completed' },
      { status: 'confirmed' },
      { status: 'awaiting-confirmation' },
      { status: 'pending' },
      { status: 'not-done' },
    ] as const;
    expect(progressOf(items)).toEqual({ done: 2, awaiting: 1, total: 5 });
    expect(progressOf([])).toEqual({ done: 0, awaiting: 0, total: 0 });
  });

  it('o progresso da semana é a soma dos dias', () => {
    expect(
      sumProgress([
        { done: 2, awaiting: 1, total: 4 },
        { done: 0, awaiting: 0, total: 0 },
        { done: 3, awaiting: 0, total: 3 },
      ]),
    ).toEqual({ done: 5, awaiting: 1, total: 7 });
  });

  it('agrupa nos três períodos, na ordem do dia, mesmo os vazios', () => {
    const items = [
      { id: 'a', period: 'evening' },
      { id: 'b', period: 'morning' },
      { id: 'c', period: 'evening' },
    ] as const;
    expect(groupByPeriod(items)).toEqual([
      { period: 'morning', items: [{ id: 'b', period: 'morning' }] },
      { period: 'afternoon', items: [] },
      {
        period: 'evening',
        items: [
          { id: 'a', period: 'evening' },
          { id: 'c', period: 'evening' },
        ],
      },
    ]);
  });

  it('diz desde quando a Ocorrência aguarda confirmação', () => {
    const task = createTask({
      id: 't1',
      familyId: 'f1',
      childId: 'ana',
      position: 0,
      today,
      input: { title: 'Ler', icon: 'livro', skill: 'studies', recurrence: { kind: 'daily' }, period: 'morning', seeds: 2 },
    });
    const [planned] = planOccurrences([task], [], today, today);
    if (!planned) throw new Error('sem plano');
    const open = openOccurrence(planned, 'f1');
    expect(awaitingSince(open)).toBeNull();

    const sentAt = new Date('2026-12-17T09:00:00-03:00');
    const started = startOccurrence(open, kid, new Date('2026-12-17T08:30:00-03:00'));
    const { occurrence } = completeOccurrence(started, { by: kid, at: sentAt, childLevel: 1 });
    expect(occurrence.status).toBe('awaiting-confirmation');
    expect(awaitingSince(occurrence)).toEqual(sentAt);
  });
});
