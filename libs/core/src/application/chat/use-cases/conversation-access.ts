import type { Actor } from '../../../domain/access/entities/actor.ts';
import type { MessageAuthor } from '../../../domain/chat/entities/message.ts';
import { assertCanUseConversation, type ConversationRef } from '../../../domain/chat/rules/chat-permissions.ts';
import type { Child } from '../../../domain/family/entities/child.ts';
import { findGuardian, type Family } from '../../../domain/family/entities/family.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { FamilyRepository } from '../../family/ports/family-repository.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';

/**
 * Confere que o Actor pode usar a Conversa da Criança e que a Criança é da Família dele
 * (`child.not-in-family` quando não é, sem revelar se ela existe em outra Família).
 */
export async function findConversationChild(
  children: ChildRepository,
  actor: Actor,
  childId: string,
): Promise<{ readonly conversation: ConversationRef; readonly child: Child }> {
  const conversation: ConversationRef = { familyId: actor.familyId, childId };
  assertCanUseConversation(actor, conversation);
  const child = await children.findById(actor.familyId, childId);
  if (!child) throw new DomainError('child.not-in-family', 'Esta criança não faz parte da família.');
  return { conversation, child };
}

export async function findActorFamily(families: FamilyRepository, actor: Actor): Promise<Family> {
  const family = await families.findById(actor.familyId);
  if (!family) throw new DomainError('family.not-found', 'Família não encontrada.');
  return family;
}

/** O autor com o nome de agora, que fica copiado na mensagem: o apelido da Criança ou o nome do Responsável. */
export async function authorOf(families: FamilyRepository, actor: Actor, child: Child): Promise<MessageAuthor> {
  if (actor.role === 'crianca') return { role: actor.role, id: actor.id, name: child.nickname };
  const guardian = findGuardian(await findActorFamily(families, actor), actor.id);
  return { role: actor.role, id: actor.id, name: guardian.name };
}

/**
 * `IdempotencyStore.once` com a Conversa como dona da chave. A porta passa a aceitar o dono como terceiro
 * argumento opcional (ADR-0034); a atribuição abaixo compila com a porta de antes e com a de depois, e o
 * adaptador que ainda não conhece o dono simplesmente o ignora.
 */
export function onceForConversation(
  store: IdempotencyStore,
  key: string,
  conversation: ConversationRef,
  action: () => Promise<void>,
): Promise<boolean> {
  const once: (key: string, action: () => Promise<void>, owner?: ConversationRef) => Promise<boolean> = store.once.bind(store);
  return once(key, action, conversation);
}
