import { z } from 'zod';

/** Corpo de erro da API: `application/problem+json` (RFC 9457) com `code` estável (ADR-0021). */
export const problemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string(),
  code: z.string(),
  /**
   * Extensão do problem+json para `occurrence.minimum-time-not-reached`: quantos segundos de foco ainda
   * faltam, para a tela mostrar "faltam N min" sem ler o texto (CA-001-22).
   */
  remainingSeconds: z.number().int().optional(),
});

export type Problem = z.infer<typeof problemSchema>;

export const PROBLEM_CONTENT_TYPE = 'application/problem+json';
