import type { Actor } from '../../../domain/access/entities/actor.ts';
import { advanceRead, type ConversationRead } from '../../../domain/chat/entities/conversation-read.ts';
import { compareMessageCursors, cursorOf, type MessageCursor } from '../../../domain/chat/entities/message.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { Clock } from '../../ports/clock.ts';
import type { ConversationReadRepository } from '../ports/conversation-read-repository.ts';
import type { ConversationRepository } from '../ports/conversation-repository.ts';
import { findConversationChild } from './conversation-access.ts';

export interface MarkReadCommand {
  readonly actor: Actor;
  readonly childId: string;
  /** Até qual mensagem o leitor viu. Padrão: a mais recente da Conversa. */
  readonly upTo?: MessageCursor;
}

export interface MarkReadDeps {
  readonly conversations: ConversationRepository;
  readonly reads: ConversationReadRepository;
  readonly children: ChildRepository;
  readonly clock: Clock;
}

/**
 * Abrir a Conversa avança a marca de "lido até" só de quem abriu (CA-004-18). A marca nunca volta e
 * nunca passa da mensagem mais recente. Conversa vazia não tem o que marcar: devolve nulo.
 */
export async function markReadUseCase(deps: MarkReadDeps, command: MarkReadCommand): Promise<ConversationRead | null> {
  const { actor, childId } = command;
  const { conversation } = await findConversationChild(deps.children, actor, childId);
  const latest = await deps.conversations.latest(conversation);
  const current = await deps.reads.find(conversation, actor.id);
  if (!latest) return current;
  const newest = cursorOf(latest);
  const upTo = command.upTo && compareMessageCursors(command.upTo, newest) < 0 ? command.upTo : newest;
  const next = advanceRead(current, { ...conversation, readerId: actor.id, readerRole: actor.role, upTo }, deps.clock.now());
  if (next !== current) await deps.reads.save(next);
  return next;
}
