import { calendarDate } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';
import { createTask, currentDefinition, endTask, revisionOn, reviseTask, type TaskInput } from './task.ts';

const today = calendarDate('2026-12-17');

const input: TaskInput = {
  title: '  Escovar os dentes ',
  icon: 'tooth',
  skill: 'self-care',
  recurrence: { kind: 'daily' },
  period: 'morning',
  seeds: 2,
};

function build(overrides: Partial<TaskInput> = {}) {
  return createTask({ id: 't1', familyId: 'f1', childId: 'c1', position: 0, today, input: { ...input, ...overrides } });
}

function codeOf(action: () => unknown): string | undefined {
  try {
    action();
  } catch (error) {
    if (error instanceof DomainError) return error.code;
    throw error;
  }
  return undefined;
}

describe('Tarefa', () => {
  it('cria com os padrões da spec: sem tempo, por nível 3, sem etapas, sem horário e sem reordenar', () => {
    const task = build();
    const definition = currentDefinition(task);
    expect(definition).toMatchObject({
      title: 'Escovar os dentes',
      steps: [],
      schedule: null,
      timing: { kind: 'none' },
      confirmation: { kind: 'by-level', level: 3 },
      childCanReorder: false,
      effectiveFrom: today,
    });
    expect(task.endsFrom).toBeNull();
  });

  it('aceita todos os campos do cadastro', () => {
    const task = build({
      steps: ['Pegar a escova', 'Escovar'],
      recurrence: { kind: 'weekly', weekdays: [5, 1, 1, 3] },
      schedule: { start: '07:00', end: '07:15' },
      timing: { kind: 'guided', durationMinutes: 20, minimumTime: true },
      confirmation: { kind: 'guardian' },
    });
    expect(currentDefinition(task).recurrence).toEqual({ kind: 'weekly', weekdays: [1, 3, 5] });
    expect(build({ timing: { kind: 'max', limitMinutes: 60 } }).revisions).toHaveLength(1);
  });

  it.each<[string, Partial<TaskInput>]>([
    ['task.title-required', { title: '   ' }],
    ['task.icon-required', { icon: '' }],
    ['task.skill-invalid', { skill: 'magic' as TaskInput['skill'] }],
    ['task.period-invalid', { period: 'dawn' as TaskInput['period'] }],
    ['task.seeds-invalid', { seeds: 0 }],
    ['task.seeds-invalid', { seeds: 11 }],
    ['task.step-empty', { steps: ['ok', ' '] }],
    ['task.recurrence-invalid', { recurrence: { kind: 'weekly', weekdays: [] } }],
    ['task.date-in-past', { recurrence: { kind: 'once', date: calendarDate('2026-12-16') } }],
    ['task.schedule-invalid', { schedule: { start: '08:00', end: '07:00' } }],
    ['task.schedule-invalid', { schedule: { start: '7h', end: '08:00' } }],
    ['task.reorder-with-schedule', { schedule: { start: '07:00', end: '08:00' }, childCanReorder: true }],
    ['task.duration-invalid', { timing: { kind: 'guided', durationMinutes: 121, minimumTime: false } }],
    ['task.limit-invalid', { timing: { kind: 'max', limitMinutes: 0 } }],
    ['task.level-invalid', { confirmation: { kind: 'by-level', level: 6 as 5 } }],
  ])('recusa com %s', (code, overrides) => {
    expect(codeOf(() => build(overrides))).toBe(code);
  });

  it('editar hoje cria uma revisão que vale a partir de amanhã; duas edições no mesmo dia viram uma', () => {
    const once = reviseTask(build(), { seeds: 5 }, today);
    const twice = reviseTask(once, { title: 'Escovar bem' }, today);
    expect(twice.revisions.map((r) => [r.effectiveFrom, r.seeds, r.title])).toEqual([
      ['2026-12-17', 2, 'Escovar os dentes'],
      ['2026-12-18', 5, 'Escovar bem'],
    ]);
    expect(revisionOn(twice, today)?.seeds).toBe(2);
    expect(revisionOn(twice, calendarDate('2026-12-30'))?.seeds).toBe(5);
    expect(revisionOn(twice, calendarDate('2026-12-16'))).toBeNull();
  });

  it('valida a edição com as mesmas regras do cadastro', () => {
    expect(codeOf(() => reviseTask(build(), { seeds: 20 }, today))).toBe('task.seeds-invalid');
  });

  it('excluir encerra as Ocorrências a partir de amanhã e impede novas edições', () => {
    const ended = endTask(build(), today);
    expect(revisionOn(ended, today)).not.toBeNull();
    expect(revisionOn(ended, calendarDate('2026-12-18'))).toBeNull();
    expect(codeOf(() => reviseTask(ended, { seeds: 3 }, today))).toBe('task.ended');
    expect(codeOf(() => endTask(ended, today))).toBe('task.ended');
  });
});
