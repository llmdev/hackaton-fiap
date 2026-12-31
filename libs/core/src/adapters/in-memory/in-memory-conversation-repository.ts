import type { ConversationRepository, MessagePageQuery } from '../../application/chat/ports/conversation-repository.ts';
import { authorIdOf, compareMessageCursors, cursorOf, type Message, type MessageCursor } from '../../domain/chat/entities/message.ts';
import type { ConversationRef } from '../../domain/chat/rules/chat-permissions.ts';

/** Mensagens em memória, filtradas pela Família como o adaptador do banco. */
export class InMemoryConversationRepository implements ConversationRepository {
  readonly messages: Message[] = [];

  async add(message: Message): Promise<void> {
    this.messages.push(message);
  }

  async findByRequestKey(conversation: ConversationRef, requestKey: string): Promise<Message | null> {
    return this.of(conversation).find((message) => message.kind !== 'system' && message.requestKey === requestKey) ?? null;
  }

  async list(conversation: ConversationRef, query: MessagePageQuery, limit: number): Promise<Message[]> {
    const all = this.of(conversation);
    if (query.kind === 'after') return all.filter((message) => this.isAfter(message, query.cursor)).slice(0, limit);
    const older = query.kind === 'before' ? all.filter((message) => compareMessageCursors(cursorOf(message), query.cursor) < 0) : all;
    return older.slice(Math.max(older.length - limit, 0));
  }

  async latest(conversation: ConversationRef): Promise<Message | null> {
    return this.of(conversation).at(-1) ?? null;
  }

  async countUnread(conversation: ConversationRef, after: MessageCursor | null, readerId: string): Promise<number> {
    return this.of(conversation).filter((message) => (after === null || this.isAfter(message, after)) && authorIdOf(message) !== readerId)
      .length;
  }

  /** As mensagens da Conversa, em ordem cronológica. */
  private of({ familyId, childId }: ConversationRef): Message[] {
    return this.messages
      .filter((message) => message.familyId === familyId && message.childId === childId)
      .sort((a, b) => compareMessageCursors(cursorOf(a), cursorOf(b)));
  }

  private isAfter(message: Message, cursor: MessageCursor): boolean {
    return compareMessageCursors(cursorOf(message), cursor) > 0;
  }
}
