import { z } from 'zod';

// Central de Alertas (spec 002, Alertas; RF08, RF18). Os Alertas são da Família: todos os Responsáveis
// veem os mesmos, e um Alerta some sozinho quando qualquer Responsável faz a ação correspondente. As
// regras (não duplicar aberto, resolução automática) ficam no core; aqui só o formato da API.

export const ALERT_KINDS = ['help-requested', 'awaiting-confirmation', 'exchange-requested', 'pattern-locked', 'new-message', 'time-up'] as const;

export const alertKindSchema = z.enum(ALERT_KINDS);

export type AlertKindDto = z.infer<typeof alertKindSchema>;

/** Sobre o que é o Alerta e o que a central mostra dele. */
export const alertSubjectSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('help-requested'), helpRequestId: z.string(), occurrenceId: z.string().nullable() }),
  z.object({ kind: z.literal('awaiting-confirmation'), occurrenceId: z.string(), taskId: z.string() }),
  z.object({ kind: z.literal('exchange-requested'), exchangeRequestId: z.string(), rewardName: z.string(), seeds: z.number().int().positive() }),
  z.object({ kind: z.literal('pattern-locked'), lockedUntil: z.iso.datetime() }),
  z.object({ kind: z.literal('new-message'), lastMessageId: z.string() }),
  z.object({ kind: z.literal('time-up'), occurrenceId: z.string(), taskId: z.string(), limitMinutes: z.number().int().positive() }),
]);

export type AlertSubjectDto = z.infer<typeof alertSubjectSchema>;

/** Quem resolveu e quando: pela ação correspondente (`action`) ou dispensado na central (`manual`). */
export const alertResolutionSchema = z.object({
  by: z.string(),
  byName: z.string(),
  at: z.iso.datetime(),
  via: z.enum(['action', 'manual']),
});

export const alertSchema = z.object({
  id: z.string(),
  childId: z.string(),
  childNickname: z.string(),
  subject: alertSubjectSchema,
  createdAt: z.iso.datetime(),
  /** Última vez que o fato aconteceu; `count` diz quantas vezes, sem duplicar o Alerta. */
  lastEventAt: z.iso.datetime(),
  count: z.number().int().positive(),
  /** Nulo enquanto está aberto. */
  resolution: alertResolutionSchema.nullable(),
});

export type AlertDto = z.infer<typeof alertSchema>;

/** POST /api/alertas/:id/dispensar responde com o Alerta resolvido (`alertSchema`). */

/** GET /api/alertas?status=open|all — padrão: só os abertos. */
export const listAlertsQuerySchema = z.object({ status: z.enum(['open', 'all']).default('open') });

export type ListAlertsQuery = z.infer<typeof listAlertsQuerySchema>;

export const alertsResponseSchema = z.object({ alerts: z.array(alertSchema) });

export type AlertsResponse = z.infer<typeof alertsResponseSchema>;

/** GET /api/alertas/contagem — selo do menu no web e no mobile, atualizado por polling (ADR-0021). */
export const alertCountResponseSchema = z.object({ open: z.number().int().min(0) });

export type AlertCountResponse = z.infer<typeof alertCountResponseSchema>;
