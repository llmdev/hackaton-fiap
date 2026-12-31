import { OCCURRENCE_STATUSES, type CalendarDate } from '@rotininha/core';
import { z } from 'zod';
import { periodSchema, scheduleSchema, skillSchema, taskTimingSchema } from './task.ts';

// "Meu dia" e "Eu escolho" (RF11, RF13), pela sessão da Criança no mobile (ADR-0031). As regras (destaque,
// atraso, quem pode reordenar) ficam no core; aqui só a forma dos dados que a API devolve e recebe.

export const occurrenceStatusSchema = z.enum(OCCURRENCE_STATUSES);

/** Um item da linha do tempo: a Ocorrência de hoje como a criança a vê. */
export const dayItemSchema = z.object({
  occurrenceId: z.string(),
  taskId: z.string(),
  period: periodSchema,
  position: z.number().int(),
  title: z.string(),
  icon: z.string(),
  skill: skillSchema,
  seeds: z.number().int(),
  steps: z.array(z.string()),
  schedule: scheduleSchema.nullable(),
  timing: taskTimingSchema,
  status: occurrenceStatusSchema,
  /** Aviso "Atrasada": não muda estado nem valor. */
  late: z.boolean(),
  canReorder: z.boolean(),
  reviewComment: z.string().nullable(),
});

export type DayItemDto = z.infer<typeof dayItemSchema>;

export const choiceOptionSchema = z.object({
  taskId: z.string(),
  title: z.string(),
  icon: z.string(),
  skill: skillSchema,
  seeds: z.number().int(),
});

export type ChoiceOptionDto = z.infer<typeof choiceOptionSchema>;

/** Escolha de hoje que a criança ainda não fez: 2 ou 3 opções. */
export const pendingChoiceSchema = z.object({
  choiceId: z.string(),
  period: periodSchema,
  options: z.array(choiceOptionSchema).min(2).max(3),
});

export type PendingChoiceDto = z.infer<typeof pendingChoiceSchema>;

/** GET /api/eu/dia, e a resposta das ações do "Eu escolho" (o dia já atualizado). */
export const myDayResponseSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .transform((value) => value as CalendarDate),
  currentPeriod: periodSchema,
  items: z.array(dayItemSchema),
  featuredOccurrenceId: z.string().nullable(),
  pendingChoices: z.array(pendingChoiceSchema),
  seedBalance: z.number().int().min(0),
});

export type MyDayResponse = z.infer<typeof myDayResponseSchema>;

/** POST /api/eu/escolhas/:id: a Tarefa escolhida. */
export const chooseMyTaskSchema = z.object({
  taskId: z.string().min(1, { error: 'Escolha uma das tarefas.' }),
});

export type ChooseMyTaskInput = z.infer<typeof chooseMyTaskSchema>;

/** POST /api/eu/ordem: sobe ou desce uma Tarefa um lugar no período (acessível, em vez de arrastar). */
export const reorderMyTaskSchema = z.object({
  taskId: z.string().min(1, { error: 'Diga qual tarefa vai mudar de lugar.' }),
  direction: z.enum(['up', 'down'], { error: 'Use "up" para subir ou "down" para descer.' }),
});

export type ReorderMyTaskInput = z.infer<typeof reorderMyTaskSchema>;
