import { CONFIRM_MANY_LIMIT, OCCURRENCE_STATUSES } from '@rotininha/core';
import { z } from 'zod';
import { skillSchema } from './task.ts';

// Concluir e confirmar (spec 001, issue #20). As regras (quem confirma, idempotência, nível da criança)
// ficam no core; aqui só a forma dos dados que a API recebe e devolve.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REVIEW_COMMENT_MAX_LENGTH = 500;

export const occurrenceStatusSchema = z.enum(OCCURRENCE_STATUSES);

/** A Ocorrência depois de concluir, confirmar ou pedir revisão: o estado e o que a tela precisa mostrar. */
export const occurrenceResultSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  childId: z.string(),
  date: z.string().regex(DATE_PATTERN),
  status: occurrenceStatusSchema,
  attempt: z.number().int().min(0),
  seeds: z.number().int(),
  seedsCredited: z.boolean(),
  /** Comentário do pedido de revisão, enquanto a criança não conclui de novo. */
  reviewComment: z.string().nullable(),
});

export type OccurrenceResultDto = z.infer<typeof occurrenceResultSchema>;

/** Resposta do "Terminei" da criança: Concluída (sementes creditadas) ou Aguardando confirmação. */
export const completeOccurrenceResponseSchema = z.object({ occurrence: occurrenceResultSchema });

export type CompleteOccurrenceResponse = z.infer<typeof completeOccurrenceResponseSchema>;

/** Resposta de uma decisão do Responsável sobre uma Ocorrência (confirmar ou pedir revisão). */
export const decisionResponseSchema = z.object({ occurrence: occurrenceResultSchema });

export type DecisionResponse = z.infer<typeof decisionResponseSchema>;

/** Uma linha da fila de confirmação, espelhando `ConfirmationQueueItem` do core. */
export const confirmationQueueItemSchema = z.object({
  occurrenceId: z.string(),
  childId: z.string(),
  childNickname: z.string(),
  taskId: z.string(),
  date: z.string().regex(DATE_PATTERN),
  title: z.string(),
  icon: z.string(),
  steps: z.array(z.string()),
  skill: skillSchema,
  seeds: z.number().int(),
  attempt: z.number().int().min(1),
  submittedAt: z.iso.datetime(),
});

export type ConfirmationQueueItemDto = z.infer<typeof confirmationQueueItemSchema>;

export const confirmationQueueResponseSchema = z.object({ items: z.array(confirmationQueueItemSchema) });

export type ConfirmationQueueResponse = z.infer<typeof confirmationQueueResponseSchema>;

/** Confirmar em lote: de 1 a 50 Ocorrências marcadas na fila. */
export const confirmManySchema = z.object({
  occurrenceIds: z
    .array(z.string().min(1))
    .min(1, { error: 'Marque pelo menos uma tarefa para confirmar.' })
    .max(CONFIRM_MANY_LIMIT, { error: `Confirme até ${CONFIRM_MANY_LIMIT} tarefas de uma vez.` }),
});

export type ConfirmManyInput = z.infer<typeof confirmManySchema>;

/** Resultado de cada item do lote: um item recusado não impede os outros. */
export const confirmManyItemResultSchema = z.discriminatedUnion('outcome', [
  z.object({ occurrenceId: z.string(), outcome: z.literal('confirmed'), occurrence: occurrenceResultSchema }),
  z.object({ occurrenceId: z.string(), outcome: z.literal('rejected'), code: z.string(), message: z.string() }),
]);

export const confirmManyResponseSchema = z.object({ results: z.array(confirmManyItemResultSchema) });

export type ConfirmManyResponse = z.infer<typeof confirmManyResponseSchema>;

/** Pedir revisão: o comentário diz à criança o que faltou. */
export const requestReviewSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(1, { error: 'Escreva o que faltou para a criança.' })
    .max(REVIEW_COMMENT_MAX_LENGTH, { error: `Use até ${REVIEW_COMMENT_MAX_LENGTH} caracteres no comentário.` }),
});

export type RequestReviewInput = z.infer<typeof requestReviewSchema>;
