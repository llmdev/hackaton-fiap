import { calendarDate } from '../../shared/calendar-date.ts';
import { createTask, endTask, type TaskInput } from '../entities/task.ts';
import { activeTasks, isTaskActive } from './active-tasks.ts';

const today = calendarDate('2026-12-17');

function task(id: string, position: number, overrides: Partial<TaskInput> = {}) {
  return createTask({
    id,
    familyId: 'f1',
    childId: 'ana',
    position,
    today,
    input: { title: id, icon: 'estrela', skill: 'home', recurrence: { kind: 'daily' }, period: 'morning', seeds: 2, ...overrides },
  });
}

describe('Tarefas ativas', () => {
  it('deixa de fora a Tarefa excluída e a de data única que já passou', () => {
    const once = task('once', 0, { recurrence: { kind: 'once', date: today } });
    expect(isTaskActive(once, today)).toBe(true);
    expect(isTaskActive(once, calendarDate('2026-12-18'))).toBe(false);
    expect(isTaskActive(endTask(task('ended', 1), today), today)).toBe(false);
  });

  it('ordena por período (manhã, tarde, noite) e, dentro dele, pela posição', () => {
    const list = activeTasks(
      [task('noite', 0, { period: 'evening' }), task('manha-2', 2), task('tarde', 1, { period: 'afternoon' }), task('manha-1', 1)],
      today,
    );
    expect(list.map((item) => item.id)).toEqual(['manha-1', 'manha-2', 'tarde', 'noite']);
  });
});
