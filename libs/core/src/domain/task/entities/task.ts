import { addDays, type CalendarDate } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';
import { type Recurrence, validateRecurrence } from './recurrence.ts';
import { isSkill, type Skill } from './skill.ts';

export const PERIODS = ['morning', 'afternoon', 'evening'] as const;
/** Período do dia: manhã, tarde ou noite. Obrigatório. */
export type Period = (typeof PERIODS)[number];

/** Horário opcional da Tarefa, em "HH:MM". */
export interface Schedule {
  readonly start: string;
  readonly end: string;
}

/** Tempo da tarefa: sem tempo (padrão), Tarefa guiada (Modo Foco) ou com tempo máximo. */
export type TaskTiming =
  | { readonly kind: 'none' }
  | { readonly kind: 'guided'; readonly durationMinutes: number; readonly minimumTime: boolean }
  | { readonly kind: 'max'; readonly limitMinutes: number };

/** Nível de habilidade, de Broto (1) a Floresta (5). */
export type SkillLevel = 1 | 2 | 3 | 4 | 5;

/** Forma de confirmação: pelo responsável, autônoma ou por nível (padrão, nível 3). */
export type ConfirmationMode =
  | { readonly kind: 'guardian' }
  | { readonly kind: 'autonomous' }
  | { readonly kind: 'by-level'; readonly level: SkillLevel };

/** O que se define no cadastro de uma Tarefa. */
export interface TaskDefinition {
  readonly title: string;
  readonly icon: string;
  readonly skill: Skill;
  readonly steps: readonly string[];
  readonly recurrence: Recurrence;
  readonly period: Period;
  readonly schedule: Schedule | null;
  readonly timing: TaskTiming;
  readonly confirmation: ConfirmationMode;
  readonly seeds: number;
  readonly childCanReorder: boolean;
}

/** Entrada de criação: os campos com padrão são opcionais. */
export type TaskInput = Pick<TaskDefinition, 'title' | 'icon' | 'skill' | 'recurrence' | 'period' | 'seeds'> &
  Partial<Pick<TaskDefinition, 'steps' | 'schedule' | 'timing' | 'confirmation' | 'childCanReorder'>>;

export type TaskChanges = Partial<TaskDefinition>;

/** Uma versão da definição, válida a partir de `effectiveFrom` até a próxima revisão. */
export interface TaskRevision extends TaskDefinition {
  readonly effectiveFrom: CalendarDate;
}

/**
 * Tarefa: definição de algo que uma única Criança executa. Não tem estado próprio (quem tem é a Ocorrência).
 * Guarda as revisões para que editar mude só as Ocorrências futuras, e `endsFrom` para que excluir
 * encerre as futuras preservando o histórico.
 */
export interface Task {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  /** Posição dentro do período, definida pelo responsável. */
  readonly position: number;
  /** Em ordem de `effectiveFrom`; nunca vazio. */
  readonly revisions: readonly [TaskRevision, ...TaskRevision[]];
  /** Primeiro dia sem Ocorrências, se a Tarefa foi excluída. */
  readonly endsFrom: CalendarDate | null;
}

export const DEFAULT_CONFIRMATION: ConfirmationMode = { kind: 'by-level', level: 3 };
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Um horário do dia em "HH:MM" (00:00 a 23:59), como no horário da Tarefa e do Compromisso. */
export function isTimeOfDay(value: string): boolean {
  return TIME_PATTERN.test(value);
}

function fail(code: string, message: string): never {
  throw new DomainError(code, message);
}

function isIntegerBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

function validateTiming(timing: TaskTiming): void {
  if (timing.kind === 'guided' && !isIntegerBetween(timing.durationMinutes, 1, 120)) {
    fail('task.duration-invalid', 'A duração da tarefa guiada vai de 1 a 120 minutos.');
  }
  if (timing.kind === 'max' && !isIntegerBetween(timing.limitMinutes, 1, 24 * 60)) {
    fail('task.limit-invalid', 'O tempo máximo precisa ser de pelo menos 1 minuto.');
  }
}

function validateDefinition(definition: TaskDefinition, today: CalendarDate): TaskDefinition {
  const title = definition.title.trim();
  if (title === '') fail('task.title-required', 'A tarefa precisa de um título.');
  if (definition.icon.trim() === '') fail('task.icon-required', 'A tarefa precisa de um ícone ou imagem.');
  if (!isSkill(definition.skill)) fail('task.skill-invalid', 'Escolha uma das Habilidades da lista.');
  if (!(PERIODS as readonly string[]).includes(definition.period)) {
    fail('task.period-invalid', 'Escolha manhã, tarde ou noite.');
  }
  if (!isIntegerBetween(definition.seeds, 1, 10)) fail('task.seeds-invalid', 'O valor vai de 1 a 10 sementes.');
  const steps = definition.steps.map((step) => step.trim());
  if (steps.some((step) => step === '')) fail('task.step-empty', 'Toda etapa precisa de um texto.');
  const recurrence = validateRecurrence(definition.recurrence);
  if (recurrence.kind === 'once' && recurrence.date < today) {
    fail('task.date-in-past', 'A data da tarefa não pode estar no passado.');
  }
  const { schedule } = definition;
  if (schedule && (!isTimeOfDay(schedule.start) || !isTimeOfDay(schedule.end) || schedule.start >= schedule.end)) {
    fail('task.schedule-invalid', 'O horário precisa de início e fim, com o fim depois do início.');
  }
  if (schedule && definition.childCanReorder) {
    fail('task.reorder-with-schedule', 'Uma tarefa com horário fica fixa: a criança não pode mudar a ordem dela.');
  }
  validateTiming(definition.timing);
  if (definition.confirmation.kind === 'by-level' && !isIntegerBetween(definition.confirmation.level, 1, 5)) {
    fail('task.level-invalid', 'O nível vai de Broto (1) a Floresta (5).');
  }
  return { ...definition, title, steps, recurrence };
}

function withDefaults(input: TaskInput): TaskDefinition {
  return {
    ...input,
    steps: input.steps ?? [],
    schedule: input.schedule ?? null,
    timing: input.timing ?? { kind: 'none' },
    confirmation: input.confirmation ?? DEFAULT_CONFIRMATION,
    childCanReorder: input.childCanReorder ?? false,
  };
}

export interface CreateTaskParams {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly position: number;
  readonly today: CalendarDate;
  readonly input: TaskInput;
}

export function createTask({ id, familyId, childId, position, today, input }: CreateTaskParams): Task {
  const definition = validateDefinition(withDefaults(input), today);
  return { id, familyId, childId, position, revisions: [{ ...definition, effectiveFrom: today }], endsFrom: null };
}

export function currentDefinition(task: Task): TaskRevision {
  return task.revisions[task.revisions.length - 1] ?? task.revisions[0];
}

function assertNotEnded(task: Task): void {
  if (task.endsFrom !== null) fail('task.ended', 'Esta tarefa foi excluída e não pode mais ser alterada.');
}

/**
 * Edita a Tarefa. A Ocorrência de hoje fica como estava (pode estar em andamento):
 * a edição vale a partir de amanhã. Duas edições no mesmo dia viram uma única revisão.
 */
export function reviseTask(task: Task, changes: TaskChanges, today: CalendarDate): Task {
  assertNotEnded(task);
  const effectiveFrom = addDays(today, 1);
  const definition = validateDefinition({ ...currentDefinition(task), ...changes }, effectiveFrom);
  const kept = task.revisions.filter((revision) => revision.effectiveFrom < effectiveFrom);
  const first = kept[0];
  const revision: TaskRevision = { ...definition, effectiveFrom };
  return { ...task, revisions: first ? [first, ...kept.slice(1), revision] : [revision] };
}

/** Exclui a Tarefa: encerra as Ocorrências a partir de amanhã e preserva o histórico. */
export function endTask(task: Task, today: CalendarDate): Task {
  assertNotEnded(task);
  return { ...task, endsFrom: addDays(today, 1) };
}

/** A revisão que vale numa data, ou `null` se a Tarefa ainda não existia ou já foi encerrada. */
export function revisionOn(task: Task, date: CalendarDate): TaskRevision | null {
  if (task.endsFrom !== null && date >= task.endsFrom) return null;
  let found: TaskRevision | null = null;
  for (const revision of task.revisions) {
    if (revision.effectiveFrom <= date) found = revision;
  }
  return found;
}

/** Muda a posição da Tarefa dentro do período (a regra de quem pode está em task-order.ts). */
export function withPosition(task: Task, position: number): Task {
  return { ...task, position };
}
