import type { ActorRole } from '../../access/entities/actor.ts';
import { DomainError } from '../../shared/domain-error.ts';

/** Uma Mensagem rápida: um texto pronto tocado num botão (spec 004). */
export interface QuickMessage {
  readonly id: string;
  readonly text: string;
}

/**
 * Mensagens rápidas da Criança, na ordem dos botões do protótipo ChatCrianca.
 * "Preciso de ajuda" abre um Pedido de ajuda (caso de uso de pedir ajuda), não é só texto.
 * "Terminei!" é só texto: não conclui nenhuma Ocorrência.
 */
export const CHILD_QUICK_MESSAGES = [
  { id: 'need-help', text: 'Preciso de ajuda' },
  { id: 'done', text: 'Terminei!' },
  { id: 'on-my-way', text: 'Já vou' },
  { id: 'thanks', text: 'Obrigado!' },
] as const satisfies readonly QuickMessage[];

/** Respostas rápidas do Responsável, na ordem dos chips do protótipo RespChat. */
export const GUARDIAN_QUICK_MESSAGES = [
  { id: 'coming', text: 'Já vou aí' },
  { id: 'yes', text: 'Pode sim!' },
  { id: 'not-now', text: 'Agora não, depois a gente vê' },
  { id: 'well-done', text: 'Muito bem!' },
] as const satisfies readonly QuickMessage[];

export type ChildQuickMessageId = (typeof CHILD_QUICK_MESSAGES)[number]['id'];
export type GuardianQuickMessageId = (typeof GUARDIAN_QUICK_MESSAGES)[number]['id'];
export type QuickMessageId = ChildQuickMessageId | GuardianQuickMessageId;

/** A Mensagem rápida da Criança que abre um Pedido de ajuda em vez de virar texto. */
export const HELP_QUICK_MESSAGE_ID: ChildQuickMessageId = 'need-help';

export const QUICK_MESSAGE_IDS: readonly QuickMessageId[] = [
  ...CHILD_QUICK_MESSAGES.map((quick) => quick.id),
  ...GUARDIAN_QUICK_MESSAGES.map((quick) => quick.id),
];

/** A lista fixa de quem escreve: a Criança vê as dela, o Responsável as dele. */
export function quickMessagesFor(role: ActorRole): readonly QuickMessage[] {
  return role === 'crianca' ? CHILD_QUICK_MESSAGES : GUARDIAN_QUICK_MESSAGES;
}

/**
 * A Mensagem rápida que vira texto na Conversa. Recusa id que não é da lista de quem escreve
 * (`message.quick-unknown`) e "Preciso de ajuda", que é um Pedido de ajuda (`message.quick-is-help`).
 */
export function findQuickMessage(role: ActorRole, id: string): QuickMessage {
  if (role === 'crianca' && id === HELP_QUICK_MESSAGE_ID) {
    throw new DomainError('message.quick-is-help', '"Preciso de ajuda" abre um pedido de ajuda, não é só uma mensagem.');
  }
  const quick = quickMessagesFor(role).find((candidate) => candidate.id === id);
  if (!quick) throw new DomainError('message.quick-unknown', 'Esta mensagem rápida não existe.');
  return quick;
}
