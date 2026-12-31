import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import type { ExchangeRequest, ExchangeRequestStatus } from '../../../domain/rewards/entities/exchange-request.ts';
import type { ExchangeRequestRepository } from '../ports/exchange-request-repository.ts';

export interface ListExchangeQueueCommand {
  readonly actor: Actor;
  /** Padrão: só os que aguardam decisão. */
  readonly status?: ExchangeRequestStatus;
}

function decidedOrRequestedAt(request: ExchangeRequest): number {
  return (request.decidedAt ?? request.requestedAt).getTime();
}

/**
 * Os Pedidos de troca da Família para o Responsável decidir. Os que aguardam vêm do mais antigo para o mais
 * novo (quem pediu primeiro é atendido primeiro); os já decididos, do mais recente para o mais antigo.
 */
export async function listExchangeQueueUseCase(
  deps: { readonly exchangeRequests: ExchangeRequestRepository },
  command: ListExchangeQueueCommand,
): Promise<ExchangeRequest[]> {
  const { actor, status = 'pending' } = command;
  assertGuardianOfFamily(actor, actor.familyId);
  const requests = await deps.exchangeRequests.listByFamily(actor.familyId, status);
  return status === 'pending'
    ? requests.sort((a, b) => a.requestedAt.getTime() - b.requestedAt.getTime())
    : requests.sort((a, b) => decidedOrRequestedAt(b) - decidedOrRequestedAt(a));
}
