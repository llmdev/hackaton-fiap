import type { ConversationReadRepository } from '../../application/chat/ports/conversation-read-repository.ts';
import type { ConversationRead } from '../../domain/chat/entities/conversation-read.ts';
import type { ConversationRef } from '../../domain/chat/rules/chat-permissions.ts';

/** Marcas de leitura em memória, uma por leitor e Conversa. */
export class InMemoryConversationReadRepository implements ConversationReadRepository {
  private readonly reads = new Map<string, ConversationRead>();

  async find({ familyId, childId }: ConversationRef, readerId: string): Promise<ConversationRead | null> {
    return this.reads.get(`${familyId}:${childId}:${readerId}`) ?? null;
  }

  async save(read: ConversationRead): Promise<void> {
    this.reads.set(`${read.familyId}:${read.childId}:${read.readerId}`, read);
  }
}
