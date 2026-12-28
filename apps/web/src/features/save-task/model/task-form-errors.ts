// Onde cada erro do core aparece no formulário de Tarefa.
export type TaskField =
  | 'target'
  | 'title'
  | 'icon'
  | 'skill'
  | 'steps'
  | 'period'
  | 'repeat'
  | 'date'
  | 'weekdays'
  | 'start'
  | 'end'
  | 'childCanReorder'
  | 'timing'
  | 'durationMinutes'
  | 'limitMinutes'
  | 'seeds'
  | 'confirmation'
  | 'level';

const FIELD_BY_CODE: Record<string, TaskField> = {
  'task.title-required': 'title',
  'task.icon-required': 'icon',
  'task.skill-invalid': 'skill',
  'task.period-invalid': 'period',
  'task.seeds-invalid': 'seeds',
  'task.step-empty': 'steps',
  'task.recurrence-invalid': 'weekdays',
  'task.date-in-past': 'date',
  'date.invalid': 'date',
  'task.schedule-invalid': 'start',
  'task.reorder-with-schedule': 'childCanReorder',
  'task.duration-invalid': 'durationMinutes',
  'task.limit-invalid': 'limitMinutes',
  'task.level-invalid': 'level',
  'task.child-not-in-family': 'target',
  'task.no-children': 'target',
};

/** Campo do formulário a que um código de erro do core se refere; nulo quando é um erro geral. */
export function fieldOfTaskError(code: string): TaskField | null {
  return FIELD_BY_CODE[code] ?? null;
}

/** Máximo de etapas no formulário (o mesmo limite do contrato). */
export const MAX_STEPS = 10;
