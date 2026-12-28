import type { Actor } from '../../access/entities/actor.ts';
import { assertGuardianOfFamily, assertSameFamily } from '../../access/rules/permissions.ts';
import { DomainError } from '../../shared/domain-error.ts';

/** A Conversa de uma Criança, identificada pela Família e pela Criança. */
export interface ConversationRef {
  readonly familyId: string;
  readonly childId: string;
}

/**
 * Quem lê e escreve numa Conversa (spec 004): a própria Criança, e qualquer Responsável da Família dela.
 * A Criança na Conversa de outra Criança é recusada com `access.other-child` (CA-004-20) e quem é de outra
 * Família, com `access.other-family` (CA-004-21). Que a Criança é mesmo da Família o caso de uso confere
 * no repositório, porque o domínio não conhece as Crianças cadastradas.
 */
export function assertCanUseConversation(actor: Actor, conversation: ConversationRef): void {
  assertSameFamily(actor, conversation.familyId);
  if (actor.role === 'crianca' && actor.id !== conversation.childId) {
    throw new DomainError('access.other-child', 'Cada criança conversa só na própria Conversa.');
  }
}

/** Só a Criança pede ajuda, e só para si (`access.child-only`). */
export function assertCanAskHelp(actor: Actor): void {
  if (actor.role !== 'crianca') {
    throw new DomainError('access.child-only', 'Só a criança pede ajuda.');
  }
}

/**
 * Resolver um Pedido de ajuda: qualquer Responsável da Família da Criança. A Criança não resolve
 * (`access.child-not-allowed`, CA-004-15) e um Responsável de outra Família é recusado (CA-004-21).
 */
export function assertCanResolveHelp(actor: Actor, request: { readonly familyId: string }): void {
  assertGuardianOfFamily(actor, request.familyId);
}
