import { OCCURRENCE_STATUSES, type CalendarDate } from '@rotininha/core';
import { z } from 'zod';
import { taskTimingSchema } from './task.ts';

// Tarefa guiada e Modo Foco (spec 001, "Tempo da tarefa e Modo Foco"), pela sessão da Criança no mobile.
// O servidor é a fonte do relógio: a resposta traz o relógio calculado e `serverNow`, e o app só interpola
// entre uma resposta e outra. As regras (tempo mínimo, "mais tempo", tempo esgotado) ficam no core.

const durationMsSchema = z.number().int().min(0);

/** O relógio da Ocorrência: a duração da guiada (com o "mais tempo") ou o limite do tempo máximo. */
export const occurrenceClockSchema = z.object({
  kind: z.enum(['guided', 'max']),
  totalMs: durationMsSchema,
  elapsedMs: durationMsSchema,
  remainingMs: durationMsSchema,
  running: z.boolean(),
  /** Na guiada, a tela pergunta "Terminou ou quer mais tempo?"; no tempo máximo, avisa que acabou. */
  finished: z.boolean(),
});

export type OccurrenceClockDto = z.infer<typeof occurrenceClockSchema>;

/**
 * GET /api/eu/tarefas/:taskId, e a resposta de começar, pausar, retomar, "mais tempo" e tempo esgotado:
 * a Ocorrência de hoje (gravada ou prevista) com as etapas e o relógio.
 */
export const guidedTaskResponseSchema = z.object({
  occurrenceId: z.string(),
  taskId: z.string(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .transform((value) => value as CalendarDate),
  title: z.string(),
  icon: z.string(),
  steps: z.array(z.string()),
  timing: taskTimingSchema,
  status: z.enum(OCCURRENCE_STATUSES),
  /** Aviso "Atrasada": não muda estado nem valor. */
  late: z.boolean(),
  /** Nulo numa Tarefa sem tempo. */
  clock: occurrenceClockSchema.nullable(),
  serverNow: z.iso.datetime(),
});

export type GuidedTaskResponse = z.infer<typeof guidedTaskResponseSchema>;
