import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { type HelpRequest, resolveHelpRequest } from '../../../domain/chat/entities/help-request.ts';
import { createSystemMessage } from '../../../domain/chat/entities/message.ts';
import { assertCanResolveHelp } from '../../../domain/chat/rules/chat-permissions.ts';
import { findGuardian } from '../../../domain/family/entities/family.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { FamilyRepository } from '../../family/ports/family-repository.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ChatNotices } from '../ports/chat-notices.ts';
import type { ConversationRepository } from '../ports/conversation-repository.ts';
import type { HelpRequestRepository } from '../ports/help-request-repository.ts';
import { findActorFamily } from './conversation-access.ts';

export interface ResolveHelpCommand {
  readonly actor: Actor;
  readonly helpRequestId: string;
}

export interface ResolveHelpDeps {
  readonly helpRequests: HelpRequestRepository;
  readonly conversations: ConversationRepository;
  readonly families: FamilyRepository;
  readonly notices: ChatNotices;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

async function findFamilyRequest(helpRequests: HelpRequestRepository, familyId: string, id: string): Promise<HelpRequest> {
  const request = await helpRequests.findById(familyId, id);
  if (!request) throw new DomainError('help.not-found', 'Pedido de ajuda não encontrado.');
  return request;
}

/**
 * "Resolvido": qualquer Responsável da Família fecha o pedido para todos, e a Conversa ganha "Pedido de
 * ajuda resolvido por <nome>" (CA-004-15). A Criança não resolve; o pedido de outra Família é tratado como
 * inexistente (CA-004-21). Resolver de novo, ou dois Responsáveis ao mesmo tempo, gera uma só mensagem.
 * Não mexe em sementes nem no estado da Ocorrência (CA-004-10).
 */
export async function resolveHelpUseCase(deps: ResolveHelpDeps, command: ResolveHelpCommand): Promise<HelpRequest> {
  const { actor, helpRequestId } = command;
  assertGuardianOfFamily(actor, actor.familyId);
  const current = await findFamilyRequest(deps.helpRequests, actor.familyId, helpRequestId);
  assertCanResolveHelp(actor, current);
  if (current.status === 'resolved') return current;

  const guardian = findGuardian(await findActorFamily(deps.families, actor), actor.id);
  const at = deps.clock.now();
  const resolved = resolveHelpRequest(current, { id: guardian.id, name: guardian.name }, at);
  if (await deps.helpRequests.resolve(resolved)) {
    const event = { kind: 'help-resolved', helpRequestId: resolved.id, resolverName: guardian.name } as const;
    await deps.conversations.add(
      createSystemMessage({ id: deps.ids.next(), familyId: resolved.familyId, childId: resolved.childId, event, at }),
    );
    await deps.notices.notify({ kind: 'help-resolved', request: resolved });
  }
  return findFamilyRequest(deps.helpRequests, actor.familyId, helpRequestId);
}
