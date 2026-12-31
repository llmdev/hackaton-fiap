import type { Actor } from '../../../domain/access/entities/actor.ts';
import {
  assertCanAskHelpOn,
  type HelpOccurrenceContext,
  type HelpRequest,
  helpStepOf,
  openHelpRequest,
} from '../../../domain/chat/entities/help-request.ts';
import { createSystemMessage } from '../../../domain/chat/entities/message.ts';
import { assertCanAskHelp } from '../../../domain/chat/rules/chat-permissions.ts';
import type { Occurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import { toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import { currentDefinition, revisionOn } from '../../../domain/task/entities/task.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { FamilyRepository } from '../../family/ports/family-repository.ts';
import { type FindOrOpenDeps, findOrOpenOccurrence } from '../../occurrence/use-cases/find-occurrence.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ChatNotices } from '../ports/chat-notices.ts';
import type { ConversationRepository } from '../ports/conversation-repository.ts';
import type { HelpRequestRepository } from '../ports/help-request-repository.ts';
import { findActorFamily, findConversationChild } from './conversation-access.ts';

/**
 * De onde veio o "Preciso de ajuda":
 * - `task`: o botão da Tarefa (lista de etapas, contagem ou Modo Foco), com a etapa que estava na tela;
 * - `chat`: a Mensagem rápida da Conversa, ligada à Ocorrência Em andamento ou Pausada iniciada por último.
 */
export type HelpSource =
  | { readonly kind: 'task'; readonly taskId: string; readonly step: number | null }
  | { readonly kind: 'chat' };

export interface AskHelpCommand {
  readonly actor: Actor;
  readonly source: HelpSource;
}

export interface AskHelpDeps extends FindOrOpenDeps {
  readonly helpRequests: HelpRequestRepository;
  readonly conversations: ConversationRepository;
  readonly children: ChildRepository;
  readonly families: FamilyRepository;
  readonly notices: ChatNotices;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

export interface AskHelpResult {
  readonly request: HelpRequest;
  /** Falso quando já havia um pedido aberto no mesmo lugar: nada novo foi gravado (CA-004-12). */
  readonly created: boolean;
  /** Os Responsáveis que leem a Conversa, para a resposta acolhedora ("Avisamos Mãe e Pai"). */
  readonly guardianNames: readonly string[];
}

/** Quando a Ocorrência passou a Em andamento pela última vez ("iniciada por último"). */
function startedAt(occurrence: Occurrence): number {
  const starts = occurrence.history.filter((event) => event.kind === 'started');
  return starts.at(-1)?.at.getTime() ?? Number.NEGATIVE_INFINITY;
}

async function contextOf(deps: AskHelpDeps, occurrence: Occurrence, stepNumber: number | null): Promise<HelpOccurrenceContext> {
  assertCanAskHelpOn(occurrence.status);
  const task = await deps.tasks.findById(occurrence.taskId);
  if (!task || task.familyId !== occurrence.familyId) throw new DomainError('task.not-found', 'Tarefa não encontrada.');
  const definition = revisionOn(task, occurrence.date) ?? currentDefinition(task);
  return {
    occurrenceId: occurrence.id,
    taskId: task.id,
    taskTitle: definition.title,
    step: helpStepOf(definition.steps, stepNumber),
  };
}

async function occurrenceContext(deps: AskHelpDeps, actor: Actor, source: HelpSource): Promise<HelpOccurrenceContext | null> {
  const date = toSaoPauloDate(deps.clock.now());
  if (source.kind === 'task') {
    const occurrence = await findOrOpenOccurrence(deps, { familyId: actor.familyId, childId: actor.id, taskId: source.taskId, date });
    return contextOf(deps, occurrence, source.step);
  }
  const running = (await deps.occurrences.listByChild(actor.id, date, date))
    .filter((occurrence) => occurrence.familyId === actor.familyId)
    .filter((occurrence) => occurrence.status === 'in-progress' || occurrence.status === 'paused')
    .sort((a, b) => startedAt(b) - startedAt(a));
  const [latest] = running;
  return latest ? contextOf(deps, latest, null) : null;
}

/**
 * "Preciso de ajuda": abre um Pedido de ajuda ligado à Ocorrência (ou a nenhuma, pela Conversa sem tarefa
 * em andamento, CA-004-14), põe na Conversa a mensagem de sistema com Tarefa e etapa (CA-004-09) e avisa
 * a central. Com um pedido já aberto no mesmo lugar, devolve esse, sem pedido nem mensagem novos
 * (CA-004-12). Nunca muda o estado da Ocorrência, o saldo nem as reservas (CA-004-10, CA-004-13).
 */
export async function askHelpUseCase(deps: AskHelpDeps, command: AskHelpCommand): Promise<AskHelpResult> {
  const { actor, source } = command;
  assertCanAskHelp(actor);
  const { conversation, child } = await findConversationChild(deps.children, actor, actor.id);
  const family = await findActorFamily(deps.families, actor);
  const guardianNames = family.guardians.map((guardian) => guardian.name);
  const occurrence = await occurrenceContext(deps, actor, source);
  const occurrenceId = occurrence?.occurrenceId ?? null;

  const existing = await deps.helpRequests.findOpen(actor.familyId, actor.id, occurrenceId);
  if (existing) return { request: existing, created: false, guardianNames };

  const at = deps.clock.now();
  const request = openHelpRequest({ id: deps.ids.next(), familyId: actor.familyId, childId: actor.id, occurrence, at });
  if (!(await deps.helpRequests.open(request))) {
    const winner = await deps.helpRequests.findOpen(actor.familyId, actor.id, occurrenceId);
    if (!winner) throw new DomainError('help.not-found', 'Pedido de ajuda não encontrado.');
    return { request: winner, created: false, guardianNames };
  }
  const event = {
    kind: 'help-asked',
    helpRequestId: request.id,
    childName: child.nickname,
    taskTitle: occurrence?.taskTitle ?? null,
    step: occurrence?.step ? { number: occurrence.step.number, total: occurrence.step.total } : null,
  } as const;
  await deps.conversations.add(createSystemMessage({ id: deps.ids.next(), ...conversation, event, at }));
  await deps.notices.notify({ kind: 'help-asked', request });
  return { request, created: true, guardianNames };
}
