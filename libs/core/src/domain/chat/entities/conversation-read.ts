import type { ActorRole } from '../../access/entities/actor.ts';
import { compareMessageCursors, type MessageCursor } from './message.ts';

/**
 * Marca de "lido até" de um leitor numa Conversa. Cada leitor (cada Responsável e a Criança) tem a sua:
 * abrir a Conversa avança só a marca de quem abriu (CA-004-18).
 */
export interface ConversationRead {
  readonly familyId: string;
  readonly childId: string;
  readonly readerId: string;
  readonly readerRole: ActorRole;
  readonly upTo: MessageCursor;
  readonly readAt: Date;
}

/**
 * Avança a marca até a mensagem dada. A marca nunca volta: marcar uma posição anterior (uma tela antiga
 * que terminou de carregar depois) devolve a marca como estava.
 */
export function advanceRead(
  current: ConversationRead | null,
  next: Omit<ConversationRead, 'readAt'>,
  at: Date,
): ConversationRead {
  if (current && compareMessageCursors(next.upTo, current.upTo) <= 0) return current;
  return { ...next, readAt: at };
}
