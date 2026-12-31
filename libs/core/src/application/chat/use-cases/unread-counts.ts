import type { Actor } from '../../../domain/access/entities/actor.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { ConversationReadRepository } from '../ports/conversation-read-repository.ts';
import type { ConversationRepository } from '../ports/conversation-repository.ts';
import { findConversationChild } from './conversation-access.ts';

export interface UnreadCount {
  readonly childId: string;
  readonly unread: number;
}

export interface UnreadCountsDeps {
  readonly conversations: ConversationRepository;
  readonly reads: ConversationReadRepository;
  readonly children: ChildRepository;
}

/**
 * Mensagens não lidas por Conversa, pela marca de quem pergunta: o Responsável recebe uma contagem por
 * Criança da Família (o ponto no botão da Criança) e a Criança, a da própria Conversa (o selo no menu).
 * As mensagens do próprio leitor não contam.
 */
export async function unreadCountsUseCase(deps: UnreadCountsDeps, command: { readonly actor: Actor }): Promise<UnreadCount[]> {
  const { actor } = command;
  const childIds =
    actor.role === 'crianca'
      ? [(await findConversationChild(deps.children, actor, actor.id)).child.id]
      : (await deps.children.listByFamily(actor.familyId)).map((child) => child.id);
  return Promise.all(
    childIds.map(async (childId) => {
      const conversation = { familyId: actor.familyId, childId };
      const read = await deps.reads.find(conversation, actor.id);
      return { childId, unread: await deps.conversations.countUnread(conversation, read?.upTo ?? null, actor.id) };
    }),
  );
}
