import { MAX_GIFT_SEEDS, MIN_GIFT_SEEDS } from '@rotininha/core';
import { z } from 'zod';

// Recompensas, Loja de trocas, Pedidos de troca e Livro de Sementes (spec 001, issue #21). As regras que
// dependem do saldo (saldo insuficiente, débito maior que o saldo) ficam no core; aqui só a forma dos dados.

const REWARD_SEEDS_MESSAGE = 'A recompensa custa de 1 a 999 sementes.';
const ADJUSTMENT_SEEDS_MESSAGE = 'O ajuste vai de 1 a 999 sementes.';
const GIFT_SEEDS_MESSAGE = `O brinde é de ${MIN_GIFT_SEEDS} a ${MAX_GIFT_SEEDS} sementes.`;

const seedsSchema = (min: number, max: number, message: string) =>
  z.coerce.number({ error: message }).int({ error: message }).min(min, { error: message }).max(max, { error: message });

/** Formulário de cadastro e edição de Recompensa. */
export const rewardFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Dê um nome para a recompensa.' })
    .max(60, { error: 'Use até 60 caracteres no nome.' }),
  seeds: seedsSchema(1, 999, REWARD_SEEDS_MESSAGE),
});

export type RewardFormInput = z.infer<typeof rewardFormSchema>;

/** Recompensa ativa como a API a devolve. */
export const rewardSchema = z.object({
  id: z.string(),
  name: z.string(),
  seeds: z.number().int(),
});

export type RewardDto = z.infer<typeof rewardSchema>;

export const rewardListResponseSchema = z.object({ rewards: z.array(rewardSchema) });

export type RewardListResponse = z.infer<typeof rewardListResponseSchema>;

export const exchangeStatusSchema = z.enum(['pending', 'approved', 'rejected']);

/** Pedido de troca: nome e custo copiados da Recompensa no momento do pedido. */
export const exchangeRequestSchema = z.object({
  id: z.string(),
  childId: z.string(),
  rewardId: z.string(),
  rewardName: z.string(),
  seeds: z.number().int(),
  status: exchangeStatusSchema,
  requestedAt: z.iso.datetime(),
  decidedBy: z.string().nullable(),
  decidedAt: z.iso.datetime().nullable(),
});

export type ExchangeRequestDto = z.infer<typeof exchangeRequestSchema>;

/**
 * A criança pede uma Recompensa. A `requestKey` é gerada pelo app a cada pedido e repetida nas novas
 * tentativas do mesmo pedido: enviado duas vezes, vira um pedido só (RF23).
 */
export const requestExchangeSchema = z.object({
  rewardId: z.string().trim().min(1, { error: 'Escolha uma recompensa.' }),
  requestKey: z.string().trim().min(1).max(64),
});

export type RequestExchangeInput = z.infer<typeof requestExchangeSchema>;

/** Uma Recompensa na Loja da criança, com quanto falta para pedir (0 quando já dá). */
export const shopRewardSchema = rewardSchema.extend({ missingSeeds: z.number().int().min(0) });

const seedSummaryShape = {
  seedBalance: z.number().int(),
  reservedSeeds: z.number().int(),
  availableSeeds: z.number().int(),
};

/** A Loja de trocas da criança: saldo disponível, Recompensas e os Pedidos que ela já fez. */
export const shopResponseSchema = z.object({
  ...seedSummaryShape,
  rewards: z.array(shopRewardSchema),
  requests: z.array(exchangeRequestSchema),
});

export type ShopResponse = z.infer<typeof shopResponseSchema>;

/** Um Pedido na fila do Responsável, com o apelido da criança que pediu. */
export const exchangeQueueItemSchema = exchangeRequestSchema.extend({ childNickname: z.string() });

export const exchangeQueueResponseSchema = z.object({ requests: z.array(exchangeQueueItemSchema) });

export type ExchangeQueueResponse = z.infer<typeof exchangeQueueResponseSchema>;

/** Ajuste de sementes: corrige um engano, sempre com motivo. */
export const adjustSeedsSchema = z.object({
  direction: z.enum(['credit', 'debit'], { error: 'Escolha se o ajuste soma ou tira sementes.' }),
  seeds: seedsSchema(1, 999, ADJUSTMENT_SEEDS_MESSAGE),
  reason: z
    .string()
    .trim()
    .min(1, { error: 'Conte o motivo do ajuste: ele serve para corrigir um engano.' })
    .max(200, { error: 'Use até 200 caracteres no motivo.' }),
});

export type AdjustSeedsInput = z.infer<typeof adjustSeedsSchema>;

/** Brinde: de 1 a 10 sementes de surpresa, com motivo opcional. */
export const giveGiftSchema = z.object({
  seeds: seedsSchema(MIN_GIFT_SEEDS, MAX_GIFT_SEEDS, GIFT_SEEDS_MESSAGE),
  reason: z
    .string()
    .trim()
    .max(200, { error: 'Use até 200 caracteres no motivo.' })
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional(),
});

export type GiveGiftInput = z.infer<typeof giveGiftSchema>;

const seedEntryBase = { id: z.string(), seeds: z.number().int(), at: z.iso.datetime() };

/** Uma linha do Livro de Sementes, como o extrato a mostra. */
export const seedEntrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('occurrence'), ...seedEntryBase, occurrenceId: z.string() }),
  z.object({ kind: z.literal('adjustment'), ...seedEntryBase, direction: z.enum(['credit', 'debit']), reason: z.string(), by: z.string() }),
  z.object({ kind: z.literal('gift'), ...seedEntryBase, reason: z.string().nullable(), by: z.string() }),
  z.object({ kind: z.literal('exchange'), ...seedEntryBase, rewardName: z.string(), by: z.string() }),
]);

export type SeedEntryDto = z.infer<typeof seedEntrySchema>;

/** O extrato de sementes de uma criança: saldo, reservas e cada linha do livro, da mais recente. */
export const seedHistoryResponseSchema = z.object({
  childId: z.string(),
  ...seedSummaryShape,
  entries: z.array(seedEntrySchema),
});

export type SeedHistoryResponse = z.infer<typeof seedHistoryResponseSchema>;

/** Os Brindes que a criança ainda não viu ("Você ganhou um brinde!"). */
export const giftNoticesResponseSchema = z.object({
  gifts: z.array(z.object({ id: z.string(), seeds: z.number().int(), reason: z.string().nullable(), at: z.iso.datetime() })),
});

export type GiftNoticesResponse = z.infer<typeof giftNoticesResponseSchema>;
