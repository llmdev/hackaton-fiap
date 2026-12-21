import type { ExchangeRequest } from '../../../domain/rewards/entities/exchange-request.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { ExchangeRequestRepository } from '../ports/exchange-request-repository.ts';

/** Busca um Pedido de troca da Família; o de outra Família é tratado como inexistente. */
export async function findFamilyExchangeRequest(
  requests: ExchangeRequestRepository,
  familyId: string,
  requestId: string,
): Promise<ExchangeRequest> {
  const request = await requests.findById(requestId);
  if (!request || request.familyId !== familyId) {
    throw new DomainError('exchange.not-found', 'Pedido de troca não encontrado.');
  }
  return request;
}
