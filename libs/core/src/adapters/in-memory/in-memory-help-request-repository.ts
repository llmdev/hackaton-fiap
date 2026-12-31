import type { HelpRequestRepository } from '../../application/chat/ports/help-request-repository.ts';
import type { HelpRequest } from '../../domain/chat/entities/help-request.ts';

/** Pedidos de ajuda em memória, com a regra de um aberto por lugar que o banco garante por índice. */
export class InMemoryHelpRequestRepository implements HelpRequestRepository {
  readonly requests: HelpRequest[] = [];

  async open(request: HelpRequest): Promise<boolean> {
    const occurrenceId = request.occurrence?.occurrenceId ?? null;
    if (await this.findOpen(request.familyId, request.childId, occurrenceId)) return false;
    this.requests.push(request);
    return true;
  }

  async resolve(request: HelpRequest): Promise<boolean> {
    const index = this.requests.findIndex((existing) => existing.id === request.id && existing.familyId === request.familyId);
    if (index === -1 || this.requests[index]?.status !== 'open') return false;
    this.requests[index] = request;
    return true;
  }

  async findById(familyId: string, id: string): Promise<HelpRequest | null> {
    return this.requests.find((request) => request.familyId === familyId && request.id === id) ?? null;
  }

  async findOpen(familyId: string, childId: string, occurrenceId: string | null): Promise<HelpRequest | null> {
    return (
      this.requests.find(
        (request) =>
          request.status === 'open' &&
          request.familyId === familyId &&
          request.childId === childId &&
          (request.occurrence?.occurrenceId ?? null) === occurrenceId,
      ) ?? null
    );
  }

  async listOpenByChild(familyId: string, childId: string): Promise<HelpRequest[]> {
    return this.requests
      .filter((request) => request.status === 'open' && request.familyId === familyId && request.childId === childId)
      .sort((a, b) => a.askedAt.getTime() - b.askedAt.getTime());
  }

  /** Conta os resolvidos também: o bônus de autonomia se perde mesmo depois de resolvido (CA-004-11). */
  async askedForHelp(occurrenceId: string): Promise<boolean> {
    return this.requests.some((request) => request.occurrence?.occurrenceId === occurrenceId);
  }
}
