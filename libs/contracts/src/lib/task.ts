import {
  PERIODS,
  SKILLS,
  type CalendarDate,
  type TaskInput,
  type TaskTarget,
  type Weekday,
} from '@rotininha/core';
import { z } from 'zod';

// Tarefas (spec 001). As regras que dependem do dia (data no passado) e as combinações proibidas
// (horário com "a criança pode mudar a ordem") ficam no core; aqui só a forma dos dados.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const skillSchema = z.enum(SKILLS, {
  error: 'Escolha uma das Habilidades da lista.',
});
export const periodSchema = z.enum(PERIODS, {
  error: 'Escolha manhã, tarde ou noite.',
});

const calendarDateSchema = z
  .string()
  .regex(DATE_PATTERN, { error: 'Escolha a data.' })
  .transform((value) => value as CalendarDate);
const weekdaySchema = z
  .number()
  .int()
  .min(0)
  .max(6)
  .transform((value) => value as Weekday);
const minutesSchema = (max: number, message: string) =>
  z
    .number({ error: message })
    .int({ error: message })
    .min(1, { error: message })
    .max(max, { error: message });
const timeSchema = z
  .string()
  .regex(TIME_PATTERN, { error: 'Use o formato HH:MM.' });

export const recurrenceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('once'), date: calendarDateSchema }),
  z.object({ kind: z.literal('daily') }),
  z.object({
    kind: z.literal('weekly'),
    weekdays: z
      .array(weekdaySchema)
      .min(1, { error: 'Escolha pelo menos um dia da semana.' }),
  }),
]);

export const scheduleSchema = z.object({ start: timeSchema, end: timeSchema });

export const taskTimingSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({
    kind: z.literal('guided'),
    durationMinutes: minutesSchema(120, 'A duração vai de 1 a 120 minutos.'),
    minimumTime: z.boolean(),
  }),
  z.object({
    kind: z.literal('max'),
    limitMinutes: minutesSchema(
      24 * 60,
      'O tempo máximo vai de 1 minuto a 24 horas.',
    ),
  }),
]);

export const skillLevelSchema = z.union(
  [z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)],
  {
    error: 'Escolha um nível de Broto a Floresta.',
  },
);
const SEEDS_MESSAGE = 'O valor vai de 1 a 10 sementes.';

export const confirmationModeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('guardian') }),
  z.object({ kind: z.literal('autonomous') }),
  z.object({ kind: z.literal('by-level'), level: skillLevelSchema }),
]);

/** Entrada de criação e edição de Tarefa, espelhando `TaskInput` do core. */
export const taskInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Dê um nome para a tarefa.' })
    .max(80, { error: 'Use até 80 caracteres no nome.' }),
  icon: z.string().trim().min(1, { error: 'Escolha um ícone.' }),
  skill: skillSchema,
  steps: z
    .array(
      z.string().trim().min(1, { error: 'Toda etapa precisa de um texto.' }),
    )
    .max(10)
    .optional(),
  recurrence: recurrenceSchema,
  period: periodSchema,
  schedule: scheduleSchema.nullable().optional(),
  timing: taskTimingSchema.optional(),
  confirmation: confirmationModeSchema.optional(),
  seeds: z
    .number({ error: SEEDS_MESSAGE })
    .int({ error: SEEDS_MESSAGE })
    .min(1, { error: SEEDS_MESSAGE })
    .max(10, { error: SEEDS_MESSAGE }),
  childCanReorder: z.boolean().optional(),
}) satisfies z.ZodType<TaskInput>;

/** Tarefa como a API a devolve: a definição que vale a partir de agora, sem as revisões. */
export const taskSchema = taskInputSchema.required().extend({
  id: z.string(),
  childId: z.string(),
  position: z.number().int(),
  schedule: scheduleSchema.nullable(),
});

export type TaskDto = z.infer<typeof taskSchema>;

/** Valor do campo "Para quem" que cria uma cópia para cada Criança. */
export const ALL_CHILDREN = 'all';

const checkbox = z
  .string()
  .optional()
  .transform((value) => value === 'on');
const text = z.string().optional().default('');

/**
 * Formulário "Nova tarefa" / "Editar tarefa", como chega do FormData: tudo texto, etapas e dias da semana
 * em listas (`getAll`). Vira `{ target, task }` com a `TaskInput` do core. Cada erro aponta para o campo.
 */
export const taskFormSchema = z
  .object({
    target: text,
    title: text,
    icon: text,
    skill: text,
    steps: z.array(z.string()).default([]),
    period: text,
    repeat: z.enum(['once', 'daily', 'weekly'], {
      error: 'Escolha quando a tarefa se repete.',
    }),
    date: text,
    weekdays: z.array(z.string()).default([]),
    hasSchedule: checkbox,
    start: text,
    end: text,
    childCanReorder: checkbox,
    timing: z.enum(['none', 'guided', 'max'], {
      error: 'Escolha como a criança faz a tarefa.',
    }),
    durationMinutes: text,
    minimumTime: checkbox,
    limitMinutes: text,
    seeds: text,
    confirmation: z.enum(['guardian', 'autonomous', 'by-level'], {
      error: 'Escolha quem confirma.',
    }),
    level: text,
  })
  .transform((form, ctx) => {
    const issue = (path: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [path], message });
      return z.NEVER;
    };
    const minutes = (value: string) =>
      /^\d+$/.test(value) ? Number(value) : Number.NaN;

    const target: TaskTarget | null =
      form.target === ALL_CHILDREN
        ? { kind: 'all-children' }
        : form.target
          ? { kind: 'child', childId: form.target }
          : null;
    if (!target) issue('target', 'Escolha para quem é a tarefa.');

    const recurrence =
      form.repeat === 'once'
        ? { kind: 'once' as const, date: form.date }
        : form.repeat === 'daily'
          ? { kind: 'daily' as const }
          : { kind: 'weekly' as const, weekdays: form.weekdays.map(Number) };
    const schedule = form.hasSchedule
      ? { start: form.start, end: form.end }
      : null;
    const timing =
      form.timing === 'guided'
        ? {
            kind: 'guided' as const,
            durationMinutes: minutes(form.durationMinutes),
            minimumTime: form.minimumTime,
          }
        : form.timing === 'max'
          ? { kind: 'max' as const, limitMinutes: minutes(form.limitMinutes) }
          : { kind: 'none' as const };
    const confirmation =
      form.confirmation === 'by-level'
        ? { kind: 'by-level' as const, level: Number(form.level) }
        : { kind: form.confirmation };

    const parsed = taskInputSchema.safeParse({
      title: form.title,
      icon: form.icon,
      skill: form.skill,
      steps: form.steps
        .map((step) => step.trim())
        .filter((step) => step !== ''),
      recurrence,
      period: form.period,
      schedule,
      timing,
      confirmation,
      seeds: minutes(form.seeds),
      childCanReorder: !schedule && form.childCanReorder,
    });
    if (!parsed.success) {
      for (const problem of parsed.error.issues)
        issue(fieldOfPath(problem.path), problem.message);
      return z.NEVER;
    }
    if (!target) return z.NEVER;
    return { target, task: parsed.data };
  });

export type TaskFormInput = z.input<typeof taskFormSchema>;

/** Campo do formulário que mostra o erro de um caminho da `TaskInput`. */
function fieldOfPath(path: readonly PropertyKey[]): string {
  const [first, second] = path.map(String);
  if (first === 'recurrence')
    return second === 'weekdays' ? 'weekdays' : 'date';
  if (first === 'schedule') return second === 'end' ? 'end' : 'start';
  if (first === 'timing')
    return second === 'limitMinutes' ? 'limitMinutes' : 'durationMinutes';
  if (first === 'confirmation') return 'level';
  if (first === 'seeds') return 'seeds';
  return first ?? 'title';
}

/** Escolha oferecida pelo Responsável: um dia, um período e 2 ou 3 Tarefas da Criança. */
export const choiceFormSchema = z.object({
  childId: z.string().min(1, { error: 'Escolha a criança.' }),
  date: calendarDateSchema,
  period: periodSchema,
  taskIds: z
    .array(z.string())
    .min(2, { error: 'Marque 2 ou 3 tarefas.' })
    .max(3, { error: 'Marque 2 ou 3 tarefas.' }),
});
