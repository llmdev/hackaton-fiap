import type { OccurrenceSeedCredit } from '../../occurrence/entities/occurrence.ts';
import { DomainError } from '../../shared/domain-error.ts';
import type { Skill } from '../../task/entities/skill.ts';

/** Brinde: de 1 a 10 sementes (spec 001). */
export const MIN_GIFT_SEEDS = 1;
export const MAX_GIFT_SEEDS = 10;

interface SeedEntryBase {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly at: Date;
}

/** Crédito de uma Ocorrência que chegou a Concluída ou Confirmada. Um por Ocorrência (ver `occurrenceSeedEntry`). */
export interface OccurrenceSeedEntry extends SeedEntryBase {
  readonly kind: 'occurrence';
  readonly occurrenceId: string;
  readonly skill: Skill;
  readonly seeds: number;
}

/** Ajuste de sementes: crédito ou débito manual de um Responsável, só para corrigir engano. Nunca é punição. */
export interface AdjustmentSeedEntry extends SeedEntryBase {
  readonly kind: 'adjustment';
  readonly direction: 'credit' | 'debit';
  readonly seeds: number;
  readonly reason: string;
  /** Id do Responsável que fez o Ajuste. */
  readonly by: string;
}

/** Brinde: crédito surpresa de um Responsável por esforço. A criança vê o aviso até abri-lo (`seenAt`). */
export interface GiftSeedEntry extends SeedEntryBase {
  readonly kind: 'gift';
  readonly seeds: number;
  readonly reason: string | null;
  /** Id do Responsável que deu o Brinde. */
  readonly by: string;
  /** Quando a criança viu o aviso "Você ganhou um brinde!"; `null` enquanto não viu. */
  readonly seenAt: Date | null;
}

/**
 * Débito de um Pedido de troca aprovado. Enquanto o pedido aguarda, as sementes ficam só reservadas (fora do
 * saldo disponível, ver `availableSeeds`); a aprovação vira esta linha. Uma por Pedido (ver `exchangeSeedEntry`).
 */
export interface ExchangeSeedEntry extends SeedEntryBase {
  readonly kind: 'exchange';
  readonly exchangeRequestId: string;
  readonly rewardName: string;
  readonly seeds: number;
  /** Id do Responsável que aprovou o Pedido. */
  readonly by: string;
}

/** Uma linha do Livro de Sementes da criança. O livro só cresce: corrigir é lançar um Ajuste. */
export type SeedEntry = OccurrenceSeedEntry | AdjustmentSeedEntry | GiftSeedEntry | ExchangeSeedEntry;

function fail(code: string, message: string): never {
  throw new DomainError(code, message);
}

/** Quanto uma linha muda o saldo: débitos (Ajuste de débito e troca aprovada) contam negativo, o resto positivo. */
export function seedDelta(entry: SeedEntry): number {
  const debit = entry.kind === 'exchange' || (entry.kind === 'adjustment' && entry.direction === 'debit');
  return debit ? -entry.seeds : entry.seeds;
}

/**
 * Saldo de sementes: a soma do livro. Nunca fica negativo, porque um débito maior que o saldo disponível é
 * recusado (`createAdjustment`) e a troca só debita o que já estava reservado. O saldo disponível desconta
 * as reservas dos Pedidos de troca que aguardam (`availableSeeds`).
 */
export function seedBalance(entries: readonly SeedEntry[]): number {
  return entries.reduce((sum, entry) => sum + seedDelta(entry), 0);
}

/** O id do crédito é a própria Ocorrência: creditar duas vezes a mesma dá a mesma linha. */
export function occurrenceSeedEntry(credit: OccurrenceSeedCredit): OccurrenceSeedEntry {
  const { occurrenceId, familyId, childId, skill, seeds, at } = credit;
  return { kind: 'occurrence', id: `occurrence:${occurrenceId}`, occurrenceId, familyId, childId, skill, seeds, at };
}

export interface AdjustmentInput {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly direction: 'credit' | 'debit';
  readonly seeds: number;
  readonly reason: string;
  readonly by: string;
  readonly at: Date;
}

/**
 * Registra um Ajuste. O motivo é obrigatório (o Ajuste corrige um engano, e o histórico diz qual), a
 * quantidade é um inteiro positivo e um débito nunca passa do saldo disponível (`balance`, já sem as
 * reservas), para o saldo não ficar negativo quando a troca reservada for aprovada.
 */
export function createAdjustment(input: AdjustmentInput, balance: number): AdjustmentSeedEntry {
  const reason = input.reason.trim();
  if (reason === '') fail('seeds.adjustment-reason-required', 'Conte o motivo do ajuste: ele serve para corrigir um engano.');
  if (!Number.isInteger(input.seeds) || input.seeds < 1) {
    fail('seeds.adjustment-amount-invalid', 'O ajuste precisa ser de pelo menos 1 semente.');
  }
  if (input.direction === 'debit' && input.seeds > balance) {
    fail('seeds.adjustment-exceeds-balance', `O saldo é de ${balance} sementes: o ajuste não pode deixá-lo negativo.`);
  }
  return { kind: 'adjustment', ...input, reason };
}

export interface GiftInput {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly seeds: number;
  readonly reason?: string | null;
  readonly by: string;
  readonly at: Date;
}

/** Dá um Brinde de 1 a 10 sementes, com motivo opcional. A criança ainda não viu o aviso. */
export function createGift(input: GiftInput): GiftSeedEntry {
  if (!Number.isInteger(input.seeds) || input.seeds < MIN_GIFT_SEEDS || input.seeds > MAX_GIFT_SEEDS) {
    fail('seeds.gift-out-of-range', `O brinde é de ${MIN_GIFT_SEEDS} a ${MAX_GIFT_SEEDS} sementes.`);
  }
  const reason = input.reason?.trim() || null;
  return { kind: 'gift', ...input, reason, seenAt: null };
}

/** A criança viu o aviso do Brinde. Ver de novo não muda a data. */
export function markGiftSeen(gift: GiftSeedEntry, at: Date): GiftSeedEntry {
  return gift.seenAt ? gift : { ...gift, seenAt: at };
}
