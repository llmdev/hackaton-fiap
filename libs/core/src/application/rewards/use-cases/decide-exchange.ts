import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { approveExchange, type ExchangeRequest, rejectExchange } from '../../../domain/rewards/entities/exchange-request.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import type { SeedLedger } from '../../seeds/ports/seed-ledger.ts';
import type { ExchangeRequestRepository } from '../ports/exchange-request-repository.ts';
import { findFamilyExchangeRequest } from './find-exchange-request.ts';

export interface DecideExchangeCommand {
  readonly actor: Actor;
  readonly exchangeRequestId: string;
}

export interface DecideExchangeDeps {
  readonly exchangeRequests: ExchangeRequestRepository;
  readonly seeds: SeedLedger;
  readonly idempotency: IdempotencyStore;
  readonly clock: Clock;
}

/** Chave da decisão sobre um Pedido: dois Responsáveis agindo ao mesmo tempo, só a primeira decisão vale. */
export function exchangeDecisionKey(exchangeRequestId: string): string {
  return `exchange.decision:${exchangeRequestId}`;
}

async function decide(
  deps: DecideExchangeDeps,
  command: DecideExchangeCommand,
  outcome: 'approved' | 'rejected',
  apply: (current: ExchangeRequest, by: string, at: Date) => Promise<void>,
): Promise<ExchangeRequest> {
  const { actor, exchangeRequestId } = command;
  const read = await findFamilyExchangeRequest(deps.exchangeRequests, actor.familyId, exchangeRequestId);
  assertGuardianOfFamily(actor, read.familyId);
  await deps.idempotency.once(exchangeDecisionKey(exchangeRequestId), async () => {
    const current = await findFamilyExchangeRequest(deps.exchangeRequests, actor.familyId, exchangeRequestId);
    await apply(current, actor.id, deps.clock.now());
  }, { familyId: read.familyId, childId: read.childId });
  const decided = await findFamilyExchangeRequest(deps.exchangeRequests, actor.familyId, exchangeRequestId);
  // Se outro Responsável decidiu o contrário primeiro, esta decisão não rodou: avisar em vez de fingir sucesso.
  if (decided.status !== outcome) {
    throw new DomainError('exchange.already-decided', 'Este pedido de troca já foi decidido por outro responsável.');
  }
  return decided;
}

/** Um Responsável aprova o Pedido de troca: a reserva vira débito no Livro de Sementes, uma única vez. */
export async function approveExchangeUseCase(deps: DecideExchangeDeps, command: DecideExchangeCommand): Promise<ExchangeRequest> {
  return decide(deps, command, 'approved', async (current, by, at) => {
    const { request, debit } = approveExchange(current, by, at);
    if (request === current) return;
    await deps.exchangeRequests.save(request);
    if (debit) await deps.seeds.add(debit);
  });
}

/** Um Responsável recusa o Pedido de troca: as sementes reservadas voltam ao saldo disponível. */
export async function rejectExchangeUseCase(deps: DecideExchangeDeps, command: DecideExchangeCommand): Promise<ExchangeRequest> {
  return decide(deps, command, 'rejected', async (current, by, at) => {
    const request = rejectExchange(current, by, at);
    if (request !== current) await deps.exchangeRequests.save(request);
  });
}
