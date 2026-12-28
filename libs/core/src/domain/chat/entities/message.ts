import type { ActorRole } from '../../access/entities/actor.ts';
import { DomainError } from '../../shared/domain-error.ts';
import type { QuickMessage } from './quick-messages.ts';

export const MESSAGE_TEXT_MAX_LENGTH = 500;

/**
 * Quem escreveu. O nome é copiado no envio: a mensagem de um Responsável removido da Família
 * continua com o nome dele (CA-004-08), e a tela não precisa buscar ninguém para mostrar o autor.
 */
export interface MessageAuthor {
  readonly role: ActorRole;
  readonly id: string;
  readonly name: string;
}

/** Etapa da Tarefa que estava na tela quando a Criança pediu ajuda (1 a `total`). */
export interface HelpStepRef {
  readonly number: number;
  readonly total: number;
}

/** O fato que gerou uma mensagem de sistema. A tela monta o texto de cada leitor a partir dele. */
export type SystemEvent =
  | {
      readonly kind: 'help-asked';
      readonly helpRequestId: string;
      readonly childName: string;
      readonly taskTitle: string | null;
      readonly step: HelpStepRef | null;
    }
  | {
      readonly kind: 'help-resolved';
      readonly helpRequestId: string;
      readonly resolverName: string;
    };

/** Campos comuns aos três tipos de Mensagem. */
interface MessageBase {
  readonly id: string;
  readonly familyId: string;
  /** A Conversa é a da Criança: uma por Criança, lida por ela e por todos os Responsáveis. */
  readonly childId: string;
  readonly text: string;
  readonly at: Date;
}

/**
 * Mensagem da Conversa (spec 004): de texto ou rápida, com autor e chave de idempotência do cliente,
 * ou de sistema, sem autor, gerada pelo app ao abrir ou resolver um Pedido de ajuda.
 * Não há edição nem exclusão de mensagem.
 */
export type Message =
  | (MessageBase & {
      readonly kind: 'text';
      readonly author: MessageAuthor;
      readonly requestKey: string;
    })
  | (MessageBase & {
      readonly kind: 'quick';
      readonly author: MessageAuthor;
      readonly requestKey: string;
      readonly quickId: string;
    })
  | (MessageBase & {
      readonly kind: 'system';
      readonly event: SystemEvent;
    });

export type MessageKind = Message['kind'];

/** Posição de uma mensagem na ordem cronológica: o instante e, no empate, o id. */
export interface MessageCursor {
  readonly at: Date;
  readonly id: string;
}

/** Ordem cronológica da Conversa; mensagens no mesmo instante saem pela ordem do id. */
export function compareMessageCursors(a: MessageCursor, b: MessageCursor): number {
  const byTime = a.at.getTime() - b.at.getTime();
  if (byTime !== 0) return byTime;
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}

export function cursorOf(message: Message): MessageCursor {
  return { at: message.at, id: message.id };
}

/**
 * Texto de uma mensagem: de 1 a 500 caracteres, sem contar os espaços das pontas, que saem.
 * Vazio, só espaços ou longo demais é recusado com `message.text-invalid` (CA-004-03).
 */
export function validMessageText(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > MESSAGE_TEXT_MAX_LENGTH) {
    throw new DomainError('message.text-invalid', `Escreva uma mensagem de 1 a ${MESSAGE_TEXT_MAX_LENGTH} caracteres.`);
  }
  return trimmed;
}

interface AuthoredMessageInput {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly author: MessageAuthor;
  readonly requestKey: string;
  readonly at: Date;
}

function validRequestKey(requestKey: string): string {
  if (requestKey.trim() === '') {
    throw new DomainError('message.request-key-required', 'O envio precisa de uma chave para não duplicar a mensagem.');
  }
  return requestKey;
}

export function createTextMessage(input: AuthoredMessageInput & { readonly text: string }): Message {
  const { id, familyId, childId, author, at } = input;
  return { kind: 'text', id, familyId, childId, author, at, requestKey: validRequestKey(input.requestKey), text: validMessageText(input.text) };
}

/** Mensagem rápida: o texto vem da lista fixa (ver `findQuickMessage`). */
export function createQuickMessage(input: AuthoredMessageInput & { readonly quick: QuickMessage }): Message {
  const { id, familyId, childId, author, at, quick } = input;
  return { kind: 'quick', id, familyId, childId, author, at, requestKey: validRequestKey(input.requestKey), quickId: quick.id, text: quick.text };
}

function stepSuffix(step: HelpStepRef | null): string {
  return step ? `, etapa ${step.number} de ${step.total}` : '';
}

/**
 * Texto de uma mensagem de sistema para quem lê. O Responsável lê "Ana pediu ajuda em Lição de casa,
 * etapa 2 de 4"; a Criança lê "Você pediu ajuda em Lição de casa".
 */
export function describeSystemEvent(event: SystemEvent, reader: ActorRole): string {
  if (event.kind === 'help-resolved') return `Pedido de ajuda resolvido por ${event.resolverName}`;
  const where = event.taskTitle ? ` em ${event.taskTitle}` : '';
  if (reader === 'crianca') return `Você pediu ajuda${where}`;
  return `${event.childName} pediu ajuda${where}${stepSuffix(event.step)}`;
}

/** Mensagem de sistema, sem autor. O texto guardado é o que os Responsáveis leem. */
export function createSystemMessage(input: {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly event: SystemEvent;
  readonly at: Date;
}): Message {
  const { id, familyId, childId, event, at } = input;
  return { kind: 'system', id, familyId, childId, event, at, text: describeSystemEvent(event, 'responsavel') };
}

/** Quem escreveu a mensagem, ou nulo na de sistema. */
export function authorIdOf(message: Message): string | null {
  return message.kind === 'system' ? null : message.author.id;
}
