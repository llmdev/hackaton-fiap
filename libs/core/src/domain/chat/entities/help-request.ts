import type { OccurrenceStatus } from '../../occurrence/entities/occurrence.ts';
import { DomainError } from '../../shared/domain-error.ts';
import type { HelpStepRef } from './message.ts';

/** Estados da Ocorrência em que a Criança pode pedir ajuda ligada a ela (spec 004, CA-004-13). */
export const HELP_ALLOWED_OCCURRENCE_STATUSES: readonly OccurrenceStatus[] = ['pending', 'in-progress', 'paused'];

/** Etapa que estava na tela, com o texto dela para o cartão do Responsável. */
export interface HelpStep extends HelpStepRef {
  readonly description: string;
}

/** A Ocorrência a que o pedido se liga, com o que a tela precisa mostrar dela. */
export interface HelpOccurrenceContext {
  readonly occurrenceId: string;
  readonly taskId: string;
  readonly taskTitle: string;
  readonly step: HelpStep | null;
}

/** Quem resolveu, com o nome copiado (como o autor de uma mensagem). */
export interface HelpResolver {
  readonly id: string;
  readonly name: string;
}

/**
 * Pedido de ajuda ("Preciso de ajuda"): nasce aberto, ligado a uma Ocorrência (ou a nenhuma, quando a
 * Criança pede pela Conversa sem tarefa em andamento) e só um Responsável o resolve. Nunca mexe em
 * sementes nem no estado da Ocorrência (RN01); o único efeito no progresso é tirar o bônus de autonomia
 * do dia, mesmo depois de resolvido (CA-001-11, CA-004-11).
 */
export interface HelpRequest {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly occurrence: HelpOccurrenceContext | null;
  readonly askedAt: Date;
  readonly status: 'open' | 'resolved';
  readonly resolvedAt: Date | null;
  readonly resolvedBy: HelpResolver | null;
}

/**
 * Recusa o pedido ligado a uma Ocorrência que já saiu de Pendente, Em andamento ou Pausada
 * (`help.occurrence-closed`). O estado da Ocorrência não muda em nenhum caso.
 */
export function assertCanAskHelpOn(status: OccurrenceStatus): void {
  if (!HELP_ALLOWED_OCCURRENCE_STATUSES.includes(status)) {
    throw new DomainError('help.occurrence-closed', 'Esta tarefa já terminou: não dá para pedir ajuda nela.');
  }
}

/**
 * A etapa que estava na tela, entre as etapas da Tarefa no dia da Ocorrência. Sem número, não há etapa.
 * Número fora de 1 a total é recusado com `help.step-invalid`.
 */
export function helpStepOf(steps: readonly string[], stepNumber: number | null): HelpStep | null {
  if (stepNumber === null) return null;
  const description = Number.isInteger(stepNumber) ? steps[stepNumber - 1] : undefined;
  if (description === undefined) {
    throw new DomainError('help.step-invalid', 'Esta etapa não existe na tarefa.');
  }
  return { number: stepNumber, total: steps.length, description };
}

export function openHelpRequest(input: {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly occurrence: HelpOccurrenceContext | null;
  readonly at: Date;
}): HelpRequest {
  const { id, familyId, childId, occurrence, at } = input;
  return { id, familyId, childId, occurrence, askedAt: at, status: 'open', resolvedAt: null, resolvedBy: null };
}

/** Resolver: fecha o pedido para todos. Resolver de novo um pedido resolvido não muda nada. */
export function resolveHelpRequest(request: HelpRequest, resolver: HelpResolver, at: Date): HelpRequest {
  if (request.status === 'resolved') return request;
  return { ...request, status: 'resolved', resolvedAt: at, resolvedBy: resolver };
}
