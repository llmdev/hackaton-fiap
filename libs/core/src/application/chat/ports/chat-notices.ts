import type { HelpRequest } from '../../../domain/chat/entities/help-request.ts';
import type { Message } from '../../../domain/chat/entities/message.ts';

/** Fato da Conversa que a central de Alertas pode querer mostrar. */
export type ChatNotice =
  | { readonly kind: 'message-sent'; readonly message: Message }
  | { readonly kind: 'help-asked'; readonly request: HelpRequest }
  | { readonly kind: 'help-resolved'; readonly request: HelpRequest };

/**
 * Saída dos fatos do chat (mensagem nova, pedido de ajuda aberto ou resolvido). Os Alertas "nova mensagem"
 * e "pedido de ajuda" são da issue #26, que substitui esta porta pela central; até lá, o adaptador só
 * registra o fato, como o alerta de login pausado (ADR-0030).
 */
export interface ChatNotices {
  notify(notice: ChatNotice): Promise<void>;
}
