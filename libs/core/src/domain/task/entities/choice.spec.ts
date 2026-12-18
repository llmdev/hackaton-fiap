import { calendarDate } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';
import { createChoice, chooseTask, hiddenTaskIds } from './choice.ts';

const base = { id: 'e1', childId: 'c1', date: calendarDate('2026-12-17'), period: 'afternoon' as const };

describe('Escolha', () => {
  it('oferece 2 ou 3 Tarefas diferentes', () => {
    expect(createChoice({ ...base, taskIds: ['a', 'b'] }).chosenTaskId).toBeNull();
    expect(() => createChoice({ ...base, taskIds: ['a'] })).toThrow(
      expect.objectContaining({ code: 'choice.size-invalid' }),
    );
    expect(() => createChoice({ ...base, taskIds: ['a', 'b', 'c', 'd'] })).toThrow(DomainError);
    expect(() => createChoice({ ...base, taskIds: ['a', 'a'] })).toThrow(
      expect.objectContaining({ code: 'choice.duplicate-task' }),
    );
  });

  it('a criança escolhe uma; escolher a mesma de novo não muda nada e trocar é recusado', () => {
    const choice = createChoice({ ...base, taskIds: ['a', 'b', 'c'] });
    expect(hiddenTaskIds(choice)).toEqual(['a', 'b', 'c']);
    const chosen = chooseTask(choice, 'b');
    expect(hiddenTaskIds(chosen)).toEqual(['a', 'c']);
    expect(chooseTask(chosen, 'b')).toBe(chosen);
    expect(() => chooseTask(chosen, 'a')).toThrow(expect.objectContaining({ code: 'choice.already-chosen' }));
    expect(() => chooseTask(choice, 'z')).toThrow(expect.objectContaining({ code: 'choice.task-not-offered' }));
  });
});
