import { AGENDA_ENTRY_TYPES, type CalendarDate } from '@rotininha/core';
import { z } from 'zod';
import { childAvatarToneSchema } from './child.ts';
import { dayItemSchema } from './my-day.ts';
import { periodSchema, skillSchema } from './task.ts';

// Painel semanal do Responsável (RF04, RF04.1). As regras (semana de segunda a domingo, o que conta
// como feito, "Esperando você") ficam no core; aqui só a forma dos dados que a API devolve e recebe.

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Use uma data no formato AAAA-MM-DD.' })
  .transform((value) => value as CalendarDate);
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** Progresso ("3 de 5"): só Ocorrências, sem Compromissos. */
export const progressSchema = z.object({
  done: z.number().int().min(0),
  awaiting: z.number().int().min(0),
  total: z.number().int().min(0),
});

export type ProgressDto = z.infer<typeof progressSchema>;

/** Um Compromisso da agenda escolar no dia (#24). */
export const agendaEntrySchema = z.object({
  id: z.string(),
  date: calendarDateSchema,
  type: z.enum(AGENDA_ENTRY_TYPES),
  title: z.string(),
  period: periodSchema,
  time: z.object({ start: timeSchema, end: timeSchema.nullable() }).nullable(),
});

export type AgendaEntryDto = z.infer<typeof agendaEntrySchema>;

export const dashboardDaySchema = z.object({
  date: calendarDateSchema,
  isToday: z.boolean(),
  progress: progressSchema,
  /** Manhã, tarde e noite, nessa ordem. */
  periods: z.array(z.object({ period: periodSchema, items: z.array(dayItemSchema) })).length(3),
  /** Ausente enquanto a agenda escolar não está ligada. */
  agenda: z.array(agendaEntrySchema).optional(),
});

export type DashboardDayDto = z.infer<typeof dashboardDaySchema>;

/** "Esperando você": Ocorrência que aguarda o Responsável confirmar. */
export const waitingOccurrenceSchema = z.object({
  occurrenceId: z.string(),
  taskId: z.string(),
  date: calendarDateSchema,
  period: periodSchema,
  title: z.string(),
  icon: z.string(),
  skill: skillSchema,
  seeds: z.number().int(),
  since: z.iso.datetime().nullable(),
});

export type WaitingOccurrenceDto = z.infer<typeof waitingOccurrenceSchema>;

/** Resumo de uma criança na visão da família. */
export const familyChildSummarySchema = z.object({
  childId: z.string(),
  nickname: z.string(),
  avatarTone: childAvatarToneSchema,
  hasPhoto: z.boolean(),
  today: progressSchema,
  waiting: z.number().int().min(0),
  focusBlocksToday: z.number().int().min(0),
});

export type FamilyChildSummaryDto = z.infer<typeof familyChildSummarySchema>;

/** Resposta do painel semanal de uma criança. */
export const weeklyDashboardResponseSchema = z.object({
  childId: z.string(),
  today: calendarDateSchema,
  currentTime: timeSchema,
  currentPeriod: periodSchema,
  weekStart: calendarDateSchema,
  weekEnd: calendarDateSchema,
  days: z.array(dashboardDaySchema).length(7),
  week: progressSchema,
  waiting: z.array(waitingOccurrenceSchema),
  focus: z.object({ blocksDoneToday: z.number().int().min(0) }),
  family: z.array(familyChildSummarySchema),
});

export type WeeklyDashboardResponse = z.infer<typeof weeklyDashboardResponseSchema>;

/** Consulta do painel: a criança e, opcionalmente, qualquer dia da semana desejada (sem ele, a de hoje). */
export const weeklyDashboardQuerySchema = z.object({
  childId: z.string().min(1, { error: 'Escolha uma criança.' }),
  week: calendarDateSchema.optional(),
});

export type WeeklyDashboardQueryInput = z.infer<typeof weeklyDashboardQuerySchema>;
