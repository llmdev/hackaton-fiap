import { calendarDate, createTask } from '@rotininha/core';
import {
  describeConfirmation,
  describeRecurrence,
  describeSchedule,
  describeTiming,
  seedsLabel,
  toTaskView,
} from './task-labels.ts';

describe('rótulos de Tarefa', () => {
  it('descreve a recorrência como o responsável fala', () => {
    expect(describeRecurrence({ kind: 'daily' })).toBe('Todo dia');
    expect(
      describeRecurrence({ kind: 'once', date: calendarDate('2026-12-25') }),
    ).toBe('Só em 25 de dezembro');
    expect(
      describeRecurrence({ kind: 'weekly', weekdays: [1, 2, 3, 4, 5] }),
    ).toBe('Segunda a sexta');
    expect(describeRecurrence({ kind: 'weekly', weekdays: [1, 3, 5] })).toBe(
      'Segunda, quarta e sexta',
    );
    expect(describeRecurrence({ kind: 'weekly', weekdays: [0] })).toBe(
      'Todo domingo',
    );
    expect(describeRecurrence({ kind: 'weekly', weekdays: [2] })).toBe(
      'Toda terça',
    );
  });

  it('descreve horário, tempo, confirmação e sementes', () => {
    expect(describeSchedule({ start: '07:30', end: '07:45' })).toBe(
      '07:30 às 07:45',
    );
    expect(describeSchedule(null)).toBeNull();
    expect(
      describeTiming({
        kind: 'guided',
        durationMinutes: 20,
        minimumTime: true,
      }),
    ).toBe('Guiada, 20 min, tempo todo');
    expect(describeTiming({ kind: 'max', limitMinutes: 60 })).toBe(
      'Até 60 min',
    );
    expect(describeTiming({ kind: 'none' })).toBeNull();
    expect(describeConfirmation({ kind: 'by-level', level: 3 })).toBe(
      'Sozinha a partir de Arbusto',
    );
    expect(seedsLabel(1)).toBe('1 semente');
    expect(seedsLabel(3)).toBe('3 sementes');
  });

  it('a Tarefa da tela traz a definição atual, sem as revisões', () => {
    const task = createTask({
      id: 't1',
      familyId: 'f1',
      childId: 'lia',
      position: 0,
      today: calendarDate('2026-12-17'),
      input: {
        title: 'Ler',
        icon: 'estrela',
        skill: 'studies',
        recurrence: { kind: 'daily' },
        period: 'evening',
        seeds: 2,
      },
    });
    expect(toTaskView(task)).toMatchObject({
      id: 't1',
      childId: 'lia',
      title: 'Ler',
      schedule: null,
      steps: [],
    });
    expect(toTaskView(task)).not.toHaveProperty('revisions');
  });
});
