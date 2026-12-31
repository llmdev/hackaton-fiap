import type { Actor } from '../../../domain/access/entities/actor.ts';
import { createQuickMessage, createTextMessage, type Message } from '../../../domain/chat/entities/message.ts';
import { findQuickMessage } from '../../../domain/chat/entities/quick-messages.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { FamilyRepository } from '../../family/ports/family-repository.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import type { ChatNotices } from '../ports/chat-notices.ts';
import type { ConversationRepository } from '../ports/conversation-repository.ts';
import { authorOf, findConversationChild, onceForConversation } from './conversation-access.ts';

/** O que se envia: um texto escrito ou uma Mensagem rápida da lista de quem escreve. */
export type MessageContent = { readonly kind: 'text'; readonly text: string } | { readonly kind: 'quick'; readonly quickId: string };

export interface SendMessageCommand {
  readonly actor: Actor;
  /** A Conversa é a desta Criança. A Criança só envia na própria. */
  readonly childId: string;
  /** Gerada pelo cliente a cada mensagem e repetida nas novas tentativas da mesma mensagem (RF23). */
  readonly requestKey: string;
  readonly content: MessageContent;
}

export interface SendMessageDeps {
  readonly conversations: ConversationRepository;
  readonly children: ChildRepository;
  readonly families: FamilyRepository;
  readonly idempotency: IdempotencyStore;
  readonly notices: ChatNotices;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/** Chave de idempotência do envio: por Criança (a Conversa) e pela chave que o cliente enviou. */
export function chatMessageKey(childId: string, requestKey: string): string {
  return `chat.message:${childId}:${requestKey}`;
}

/**
 * Envia uma mensagem de texto ou rápida na Conversa da Criança. O texto é validado antes de qualquer
 * gravação (CA-004-03). Reenviar com a mesma chave devolve a mensagem já gravada, sem duplicar (CA-004-04).
 * "Terminei!" é só texto: nenhuma Ocorrência muda (CA-004-07).
 */
export async function sendMessageUseCase(deps: SendMessageDeps, command: SendMessageCommand): Promise<Message> {
  const { actor, childId, requestKey, content } = command;
  const { conversation, child } = await findConversationChild(deps.children, actor, childId);
  const author = await authorOf(deps.families, actor, child);
  const base = { id: deps.ids.next(), familyId: actor.familyId, childId, author, requestKey, at: deps.clock.now() };
  const message =
    content.kind === 'text'
      ? createTextMessage({ ...base, text: content.text })
      : createQuickMessage({ ...base, quick: findQuickMessage(actor.role, content.quickId) });
  await onceForConversation(deps.idempotency, chatMessageKey(childId, requestKey), conversation, async () => {
    await deps.conversations.add(message);
    await deps.notices.notify({ kind: 'message-sent', message });
  });
  const sent = await deps.conversations.findByRequestKey(conversation, requestKey);
  if (!sent) throw new DomainError('message.not-found', 'Mensagem não encontrada.');
  return sent;
}
