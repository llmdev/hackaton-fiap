import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { availableSeeds, type ExchangeRequest, requestExchange } from '../../../domain/rewards/entities/exchange-request.ts';
import { isActiveReward } from '../../../domain/rewards/entities/reward.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import type { SeedLedger } from '../../seeds/ports/seed-ledger.ts';
import type { ExchangeRequestRepository } from '../ports/exchange-request-repository.ts';
import type { RewardRepository } from '../ports/reward-repository.ts';

export interface RequestExchangeCommand {
  readonly actor: Actor;
  readonly rewardId: string;
  /** Gerada pelo cliente a cada pedido e repetida nas novas tentativas do mesmo pedido. */
  readonly requestKey: string;
}

export interface RequestExchangeDeps {
  readonly rewards: RewardRepository;
  readonly exchangeRequests: ExchangeRequestRepository;
  readonly seeds: SeedLedger;
  readonly idempotency: IdempotencyStore;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/** Chave de idempotência do Pedido de troca: por criança e pela chave que o cliente enviou. */
export function exchangeRequestKey(childId: string, requestKey: string): string {
  return `exchange.request:${childId}:${requestKey}`;
}

/**
 * A criança pede uma Recompensa da loja da Família: as sementes ficam reservadas e saem do saldo disponível.
 * Sem saldo disponível suficiente, o pedido é recusado com mensagem acolhedora. O mesmo pedido enviado de
 * novo com a mesma chave devolve o Pedido já feito, sem reservar em dobro (RF23).
 */
export async function requestExchangeUseCase(deps: RequestExchangeDeps, command: RequestExchangeCommand): Promise<ExchangeRequest> {
  const { actor, rewardId, requestKey } = command;
  assertChild(actor);
  const childId = actor.id;
  await deps.idempotency.once(exchangeRequestKey(childId, requestKey), async () => {
    const reward = await deps.rewards.findById(rewardId);
    if (!reward || reward.familyId !== actor.familyId || !isActiveReward(reward)) {
      throw new DomainError('reward.not-found', 'Recompensa não encontrada.');
    }
    const entries = (await deps.seeds.listByChild(childId)).filter((entry) => entry.familyId === actor.familyId);
    const requests = (await deps.exchangeRequests.listByChild(childId)).filter((request) => request.familyId === actor.familyId);
    const request = requestExchange(
      { id: deps.ids.next(), childId, requestKey, reward, at: deps.clock.now() },
      availableSeeds(entries, requests),
    );
    await deps.exchangeRequests.save(request);
  });
  const request = await deps.exchangeRequests.findByRequestKey(childId, requestKey);
  if (!request || request.familyId !== actor.familyId) {
    throw new DomainError('exchange.not-found', 'Pedido de troca não encontrado.');
  }
  return request;
}
