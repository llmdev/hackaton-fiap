import { calendarDate } from '../../shared/calendar-date.ts';
import { createTask, type TaskInput } from '../entities/task.ts';
import { moveTask } from './task-order.ts';

function task(id: string, position: number, overrides: Partial<TaskInput> = {}) {
  return createTask({
    id,
    familyId: 'f1',
    childId: 'c1',
    position,
    today: calendarDate('2026-12-17'),
    input: { title: id, icon: 'star', skill: 'home', recurrence: { kind: 'daily' }, period: 'morning', seeds: 1, ...overrides },
  });
}

const scheduled = task('café', 0, { schedule: { start: '07:00', end: '07:30' } });
const locked = task('cama', 1);
const free = task('mochila', 2, { childCanReorder: true });
const period = [free, locked, scheduled];

describe('Ordem das Tarefas no período', () => {
  it('CA-001-20: a criança não reordena uma Tarefa com horário', () => {
    expect(() => moveTask(period, 'café', 2, 'crianca')).toThrow(
      expect.objectContaining({ code: 'task.reorder-scheduled' }),
    );
  });

  it('CA-001-20: a criança não reordena uma Tarefa sem horário e sem a permissão de reordenar', () => {
    expect(() => moveTask(period, 'cama', 0, 'crianca')).toThrow(
      expect.objectContaining({ code: 'task.reorder-not-allowed' }),
    );
  });

  it('a criança reordena uma Tarefa sem horário que tem a permissão', () => {
    const moved = moveTask(period, 'mochila', 0, 'crianca');
    expect(moved.map((t) => [t.id, t.position])).toEqual([
      ['mochila', 0],
      ['café', 1],
      ['cama', 2],
    ]);
  });

  it('o responsável reordena qualquer Tarefa sem horário, mas a com horário fica fixa', () => {
    expect(moveTask(period, 'cama', 0, 'responsavel').map((t) => t.id)).toEqual(['cama', 'café', 'mochila']);
    expect(() => moveTask(period, 'café', 1, 'responsavel')).toThrow(
      expect.objectContaining({ code: 'task.reorder-scheduled' }),
    );
  });

  it('recusa Tarefa fora do período e posição fora da lista', () => {
    expect(() => moveTask(period, 'x', 0, 'responsavel')).toThrow(expect.objectContaining({ code: 'task.not-found' }));
    expect(() => moveTask(period, 'cama', 3, 'responsavel')).toThrow(
      expect.objectContaining({ code: 'task.position-invalid' }),
    );
  });
});
