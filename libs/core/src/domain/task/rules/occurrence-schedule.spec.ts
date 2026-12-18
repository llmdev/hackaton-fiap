import { calendarDate, weekdayOf } from '../../shared/calendar-date.ts';
import { createChoice, chooseTask } from '../entities/choice.ts';
import { planOccurrences } from './occurrence-schedule.ts';
import { createTask, reviseTask, type TaskInput } from '../entities/task.ts';

// Semana de segunda 14/12/2026 a domingo 20/12/2026.
const monday = calendarDate('2026-12-14');
const sunday = calendarDate('2026-12-20');

function task(id: string, overrides: Partial<TaskInput> = {}, position = 0) {
  return createTask({
    id,
    familyId: 'f1',
    childId: 'c1',
    position,
    today: monday,
    input: { title: id, icon: 'star', skill: 'home', recurrence: { kind: 'daily' }, period: 'morning', seeds: 1, ...overrides },
  });
}

describe('Geração de Ocorrências', () => {
  it('CA-001-01: uma Tarefa às segundas, quartas e sextas gera exatamente 3 Ocorrências na semana, nesses dias', () => {
    const weekly = task('lição', { recurrence: { kind: 'weekly', weekdays: [1, 3, 5] } });

    const occurrences = planOccurrences([weekly], [], monday, sunday);

    expect(occurrences.map((o) => o.date)).toEqual(['2026-12-14', '2026-12-16', '2026-12-18']);
    expect(occurrences.map((o) => weekdayOf(o.date))).toEqual([1, 3, 5]);
  });

  it('gera todo dia e data única', () => {
    const daily = task('daily');
    const once = task('once', { recurrence: { kind: 'once', date: calendarDate('2026-12-16') } });
    const occurrences = planOccurrences([daily, once], [], monday, sunday);
    expect(occurrences.filter((o) => o.taskId === 'daily')).toHaveLength(7);
    expect(occurrences.filter((o) => o.taskId === 'once').map((o) => o.date)).toEqual(['2026-12-16']);
  });

  it('ordena por dia, período e posição', () => {
    const evening = task('noite', { period: 'evening' }, 0);
    const second = task('segunda', {}, 2);
    const first = task('primeira', {}, 1);
    const occurrences = planOccurrences([evening, second, first], [], monday, monday);
    expect(occurrences.map((o) => o.taskId)).toEqual(['primeira', 'segunda', 'noite']);
  });

  it('usa a definição que valia em cada dia', () => {
    const edited = reviseTask(task('t'), { seeds: 4 }, calendarDate('2026-12-16'));
    const seeds = planOccurrences([edited], [], monday, sunday).map((o) => o.definition.seeds);
    expect(seeds).toEqual([1, 1, 1, 4, 4, 4, 4]);
  });

  it('Tarefas de uma Escolha ainda não feita não viram Ocorrência naquele dia', () => {
    const choice = createChoice({ id: 'e1', childId: 'c1', date: monday, period: 'morning', taskIds: ['a', 'b'] });
    const occurrences = planOccurrences([task('a'), task('b')], [choice], monday, calendarDate('2026-12-15'));
    expect(occurrences.map((o) => `${o.date} ${o.taskId}`)).toEqual(['2026-12-15 a', '2026-12-15 b']);
    const chosen = chooseTask(choice, 'b');
    expect(planOccurrences([task('a'), task('b')], [chosen], monday, monday).map((o) => o.taskId)).toEqual(['b']);
  });
});
