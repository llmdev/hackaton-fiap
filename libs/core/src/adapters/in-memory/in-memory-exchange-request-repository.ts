import type { ExchangeRequestRepository } from '../../application/rewards/ports/exchange-request-repository.ts';
import type { ExchangeRequest, ExchangeRequestStatus } from '../../domain/rewards/entities/exchange-request.ts';

/** Pedidos de troca em memória. `requests` ajuda os testes. */
export class InMemoryExchangeRequestRepository implements ExchangeRequestRepository {
  readonly requests: ExchangeRequest[] = [];

  async save(request: ExchangeRequest): Promise<void> {
    const index = this.requests.findIndex((existing) => existing.id === request.id);
    if (index === -1) this.requests.push(request);
    else this.requests[index] = request;
  }

  async findById(id: string): Promise<ExchangeRequest | null> {
    return this.requests.find((request) => request.id === id) ?? null;
  }

  async findByRequestKey(childId: string, requestKey: string): Promise<ExchangeRequest | null> {
    return this.requests.find((request) => request.childId === childId && request.requestKey === requestKey) ?? null;
  }

  async listByChild(childId: string): Promise<ExchangeRequest[]> {
    return this.requests.filter((request) => request.childId === childId);
  }

  async listByFamily(familyId: string, status?: ExchangeRequestStatus): Promise<ExchangeRequest[]> {
    return this.requests.filter((request) => request.familyId === familyId && (status === undefined || request.status === status));
  }
}
