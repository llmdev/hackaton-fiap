import { FOCUS_BLOCK_STATUSES } from '@rotininha/core';
import { z } from 'zod';

// Sessão de foco (spec 001): blocos livres, sem Tarefa, com pausa guiada entre eles. Os tamanhos
// possíveis dependem da idade e quem confere é o core; aqui só a forma dos dados.

/** Um Bloco de foco como a API devolve. */
export const focusBlockSchema = z.object({
  id: z.string(),
  minutes: z.number().int().positive(),
  status: z.enum(FOCUS_BLOCK_STATUSES),
  startedAt: z.iso.datetime(),
  /** Nulo enquanto o bloco roda. */
  endedAt: z.iso.datetime().nullable(),
});

export type FocusBlockDto = z.infer<typeof focusBlockSchema>;

const minutesSchema = z.number().int().positive();

/** GET /api/eu/foco: o que a tela da Sessão de foco mostra ao abrir. */
export const focusSessionResponseSchema = z.object({
  /** Os 3 tamanhos de bloco, em minutos, que a idade da criança permite. */
  options: z.tuple([minutesSchema, minutesSchema, minutesSchema]),
  /** Blocos feitos hoje em America/Sao_Paulo; zera à meia-noite. */
  doneToday: z.number().int().min(0),
  /** O bloco que ainda está rodando, ou nulo. */
  running: focusBlockSchema.nullable(),
  breakMinutes: minutesSchema,
  /** Fonte do relógio: o app interpola o bloco em andamento a partir daqui. */
  serverNow: z.iso.datetime(),
});

export type FocusSessionResponse = z.infer<typeof focusSessionResponseSchema>;

/** POST /api/eu/foco/blocos: o tamanho escolhido. Se ele vale para a idade, o core decide. */
export const startFocusBlockSchema = z.object({
  minutes: z
    .number({ error: 'Escolha o tamanho do bloco.' })
    .int({ error: 'Escolha um dos tamanhos de bloco.' })
    .positive({ error: 'Escolha um dos tamanhos de bloco.' }),
});

export type StartFocusBlockInput = z.infer<typeof startFocusBlockSchema>;
