import { type ExchangeSeedEntry, type SeedEntry, seedBalance } from '../../seeds/entities/seed-entry.ts';
import { DomainError } from '../../shared/domain-error.ts';
import type { Reward } from './reward.ts';

/** Aguardando (sementes reservadas), Aprovado (debitado) ou Recusado (reserva devolvida). */
export type ExchangeRequestStatus = 'pending' | 'approved' | 'rejected';

/**
 * Pedido de troca: a Criança pede uma Recompensa e as Sementes ficam reservadas (saem do saldo disponível)
 * até um Responsável aprovar (débito) ou recusar (devolução). Nome e custo são copiados da Recompensa no
 * momento do pedido: mudar a Recompensa depois não muda a reserva.
 */
export interface ExchangeRequest {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  /** Chave de idempotência enviada pelo cliente: o mesmo pedido enviado duas vezes vira um só (RF23). */
  readonly requestKey: string;
  readonly rewardId: string;
  readonly rewardName: string;
  readonly seeds: number;
  readonly status: ExchangeRequestStatus;
  readonly requestedAt: Date;
  /** Quem aprovou ou recusou, e quando; `null` enquanto aguarda. */
  readonly decidedBy: string | null;
  readonly decidedAt: Date | null;
}

/** Sementes reservadas: a soma dos Pedidos de troca que aguardam decisão. */
export function reservedSeeds(requests: readonly ExchangeRequest[]): number {
  return requests.filter((request) => request.status === 'pending').reduce((sum, request) => sum + request.seeds, 0);
}

/** Saldo disponível: o saldo do livro menos as reservas. É o que a criança pode pedir. */
export function availableSeeds(entries: readonly SeedEntry[], requests: readonly ExchangeRequest[]): number {
  return seedBalance(entries) - reservedSeeds(requests);
}

export interface ExchangeRequestInput {
  readonly id: string;
  readonly childId: string;
  readonly requestKey: string;
  readonly reward: Reward;
  readonly at: Date;
}

/**
 * A criança pede uma Recompensa: só com saldo disponível suficiente. A recusa por saldo tem código estável
 * (`exchange.insufficient-seeds`) e uma mensagem acolhedora: dizer quanto falta, nunca repreender.
 */
export function requestExchange(input: ExchangeRequestInput, available: number): ExchangeRequest {
  const { id, childId, requestKey, reward, at } = input;
  if (requestKey.trim() === '') {
    throw new DomainError('exchange.request-key-required', 'O pedido precisa de uma chave de idempotência.');
  }
  if (reward.seeds > available) {
    const missing = reward.seeds - available;
    throw new DomainError(
      'exchange.insufficient-seeds',
      `Faltam ${missing} ${missing === 1 ? 'semente' : 'sementes'} para ${reward.name}. Continue cuidando da sua rotina que você chega lá!`,
    );
  }
  return {
    id,
    familyId: reward.familyId,
    childId,
    requestKey,
    rewardId: reward.id,
    rewardName: reward.name,
    seeds: reward.seeds,
    status: 'pending',
    requestedAt: at,
    decidedBy: null,
    decidedAt: null,
  };
}

export interface ExchangeDecision {
  readonly request: ExchangeRequest;
  /** O débito no Livro de Sementes, só quando a decisão aprovou agora; `null` se nada mudou ou se recusou. */
  readonly debit: ExchangeSeedEntry | null;
}

function decide(request: ExchangeRequest, status: 'approved' | 'rejected', by: string, at: Date): ExchangeRequest {
  if (request.status !== 'pending') {
    throw new DomainError('exchange.already-decided', 'Este pedido de troca já foi decidido por outro responsável.');
  }
  return { ...request, status, decidedBy: by, decidedAt: at };
}

/** O débito de um Pedido aprovado. O id é o próprio Pedido: aprovar duas vezes dá a mesma linha. */
export function exchangeSeedEntry(request: ExchangeRequest, by: string, at: Date): ExchangeSeedEntry {
  const { id, familyId, childId, rewardName, seeds } = request;
  return { kind: 'exchange', id: `exchange:${id}`, exchangeRequestId: id, familyId, childId, rewardName, seeds, by, at };
}

/** Aprovar: a reserva vira débito no livro. Aprovar de novo um Pedido aprovado não muda nada. */
export function approveExchange(request: ExchangeRequest, by: string, at: Date): ExchangeDecision {
  if (request.status === 'approved') return { request, debit: null };
  const approved = decide(request, 'approved', by, at);
  return { request: approved, debit: exchangeSeedEntry(approved, by, at) };
}

/** Recusar: a reserva some e as sementes voltam ao saldo disponível. Recusar de novo não muda nada. */
export function rejectExchange(request: ExchangeRequest, by: string, at: Date): ExchangeRequest {
  if (request.status === 'rejected') return request;
  return decide(request, 'rejected', by, at);
}
