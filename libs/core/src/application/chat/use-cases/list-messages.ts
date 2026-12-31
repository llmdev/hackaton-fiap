import type { Actor } from '../../../domain/access/entities/actor.ts';
import type { HelpRequest } from '../../../domain/chat/entities/help-request.ts';
import type { Message } from '../../../domain/chat/entities/message.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import { MESSAGE_PAGE_SIZE, type ConversationRepository, type MessagePageQuery } from '../ports/conversation-repository.ts';
import type { HelpRequestRepository } from '../ports/help-request-repository.ts';
import { findConversationChild } from './conversation-access.ts';

export interface ListMessagesCommand {
  readonly actor: Actor;
  readonly childId: string;
  /** Padrão: as mais recentes. */
  readonly query?: MessagePageQuery;
}

export interface ListMessagesDeps {
  readonly conversations: ConversationRepository;
  readonly helpRequests: HelpRequestRepository;
  readonly children: ChildRepository;
}

export interface MessagePage {
  /** Em ordem cronológica, no máximo 50. */
  readonly messages: readonly Message[];
  /**
   * Se há mais mensagens além da página: antes dela (em `latest` e `before`) ou depois dela (em `after`,
   * quando chegaram mais de 50 desde a última consulta).
   */
  readonly hasMore: boolean;
  /** Os pedidos de ajuda abertos da Criança: o cartão "Pedido de ajuda aberto" no topo da Conversa. */
  readonly openHelpRequests: readonly HelpRequest[];
}

/**
 * Uma página da Conversa: as 50 mais recentes, as 50 anteriores a uma mensagem (sem repetir nenhuma,
 * CA-004-05) ou as que chegaram depois da última que o cliente tem (polling, ADR-0021).
 */
export async function listMessagesUseCase(deps: ListMessagesDeps, command: ListMessagesCommand): Promise<MessagePage> {
  const { actor, childId } = command;
  const query = command.query ?? { kind: 'latest' };
  const { conversation } = await findConversationChild(deps.children, actor, childId);
  const found = await deps.conversations.list(conversation, query, MESSAGE_PAGE_SIZE + 1);
  const hasMore = found.length > MESSAGE_PAGE_SIZE;
  const messages = !hasMore ? found : query.kind === 'after' ? found.slice(0, MESSAGE_PAGE_SIZE) : found.slice(1);
  const openHelpRequests = await deps.helpRequests.listOpenByChild(actor.familyId, childId);
  return { messages, hasMore, openHelpRequests };
}
