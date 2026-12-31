import type { Message, MessageCursor } from '../../../domain/chat/entities/message.ts';
import type { ConversationRef } from '../../../domain/chat/rules/chat-permissions.ts';

/** A Conversa abre com as 50 mensagens mais recentes e carrega as anteriores de 50 em 50 (spec 004). */
export const MESSAGE_PAGE_SIZE = 50;

/**
 * Que pedaço da Conversa ler, sempre pela posição `(at, id)` (ver `compareMessageCursors`):
 * - `latest`: as mais recentes;
 * - `before`: as imediatamente anteriores ao cursor (carregar mais antigas);
 * - `after`: as imediatamente posteriores ao cursor (polling: só o que chegou depois da última recebida).
 */
export type MessagePageQuery =
  | { readonly kind: 'latest' }
  | { readonly kind: 'before'; readonly cursor: MessageCursor }
  | { readonly kind: 'after'; readonly cursor: MessageCursor };

/** Mensagens da Conversa de cada Criança. Toda leitura e escrita é filtrada pela Família (ADR-0016). */
export interface ConversationRepository {
  /** Grava uma mensagem nova. Mensagem não se edita nem se apaga (só some com a Criança, CA-004-22). */
  add(message: Message): Promise<void>;
  /** A mensagem enviada com esta chave de idempotência, se houver (CA-004-04). */
  findByRequestKey(conversation: ConversationRef, requestKey: string): Promise<Message | null>;
  /**
   * Até `limit` mensagens do pedaço pedido, sempre em ordem cronológica. Em `latest` e `before`, as `limit`
   * mais próximas do fim (ou do cursor); em `after`, as `limit` logo depois do cursor.
   */
  list(conversation: ConversationRef, query: MessagePageQuery, limit: number): Promise<Message[]>;
  /** A mensagem mais recente da Conversa, ou nulo se ela está vazia. */
  latest(conversation: ConversationRef): Promise<Message | null>;
  /**
   * Quantas mensagens depois do cursor (todas, sem cursor) não foram escritas por `readerId`.
   * As de sistema contam: o pedido de ajuda aberto ou resolvido é novidade para todos.
   */
  countUnread(conversation: ConversationRef, after: MessageCursor | null, readerId: string): Promise<number>;
}
