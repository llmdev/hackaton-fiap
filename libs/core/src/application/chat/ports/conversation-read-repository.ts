import type { ConversationRead } from '../../../domain/chat/entities/conversation-read.ts';
import type { ConversationRef } from '../../../domain/chat/rules/chat-permissions.ts';

/** Marcas de "lido até", uma por leitor em cada Conversa. Filtradas pela Família (ADR-0016). */
export interface ConversationReadRepository {
  find(conversation: ConversationRef, readerId: string): Promise<ConversationRead | null>;
  save(read: ConversationRead): Promise<void>;
}
