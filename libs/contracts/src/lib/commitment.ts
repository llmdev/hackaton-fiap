import {
  COMMITMENT_NOTE_MAX,
  COMMITMENT_TITLE_MAX,
  COMMITMENT_TYPES,
  type CalendarDate,
  type CommitmentInput,
  type Weekday,
} from '@rotininha/core';
import { z } from 'zod';
import { periodSchema } from './task.ts';

// Compromissos da agenda escolar (spec 003). As regras (fim depois do início, término depois da data,
// Criança da Família) ficam no core; aqui só a forma dos dados, com a mesma mensagem por campo.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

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
const timeSchema = z.string().regex(TIME_PATTERN, { error: 'Use o formato HH:MM.' });

export const commitmentTypeSchema = z.enum(COMMITMENT_TYPES, {
  error: 'Escolha Prova, Entrega ou Evento.',
});

export const commitmentRepeatSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('once') }),
  z.object({
    kind: z.literal('weekly'),
    weekdays: z.array(weekdaySchema).min(1, { error: 'Escolha pelo menos um dia da semana.' }),
    until: calendarDateSchema.nullable(),
  }),
]);

export const commitmentTimeSchema = z.object({ start: timeSchema, end: timeSchema.nullable() });

export const commitmentAudienceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('family') }),
  z.object({
    kind: z.literal('children'),
    childIds: z.array(z.string().min(1)).min(1, { error: 'Escolha a Família toda ou pelo menos uma criança.' }),
  }),
]);

/** Entrada de criação e de edição (a edição manda o Compromisso inteiro), espelhando `CommitmentInput` do core. */
export const commitmentInputSchema = z.object({
  type: commitmentTypeSchema,
  title: z
    .string()
    .trim()
    .min(1, { error: 'Dê um título para o compromisso.' })
    .max(COMMITMENT_TITLE_MAX, { error: `Use até ${COMMITMENT_TITLE_MAX} caracteres no título.` }),
  note: z
    .string()
    .trim()
    .max(COMMITMENT_NOTE_MAX, { error: `Use até ${COMMITMENT_NOTE_MAX} caracteres na observação.` })
    .nullable()
    .optional(),
  date: calendarDateSchema,
  repeat: commitmentRepeatSchema.optional(),
  period: periodSchema,
  time: commitmentTimeSchema.nullable().optional(),
  audience: commitmentAudienceSchema,
}) satisfies z.ZodType<CommitmentInput>;

/** Compromisso como a API devolve, sem a Família (vem da sessão). */
export const commitmentSchema = commitmentInputSchema.required().extend({
  id: z.string(),
  note: z.string().nullable(),
  time: commitmentTimeSchema.nullable(),
});

export type CommitmentDto = z.infer<typeof commitmentSchema>;

/**
 * Item de Compromisso na linha do tempo do "Meu dia" e na Agenda do painel. O `kind` separa o
 * Compromisso da Ocorrência na mesma lista: ele não tem estado, Sementes nem ação.
 */
export const commitmentAgendaItemSchema = z.object({
  kind: z.literal('commitment'),
  date: calendarDateSchema,
  commitment: commitmentSchema,
});

export type CommitmentAgendaItemDto = z.infer<typeof commitmentAgendaItemSchema>;

/** Agenda de uma Criança num intervalo, ou o "Vem aí" (Provas e Entregas dos próximos 3 dias). */
export const commitmentAgendaSchema = z.object({ items: z.array(commitmentAgendaItemSchema) });

/** Consulta da agenda: `?childId=…&from=AAAA-MM-DD&to=AAAA-MM-DD`. */
export const commitmentAgendaQuerySchema = z.object({
  childId: z.string().min(1, { error: 'Escolha a criança.' }),
  from: calendarDateSchema,
  to: calendarDateSchema,
});
