import type { ActorRole } from '../../access/entities/actor.ts';
import { type CalendarDate, toSaoPauloDate, toSaoPauloTime } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';
import type { Skill } from '../../task/entities/skill.ts';
import type { ConfirmationMode, Schedule, SkillLevel, TaskTiming } from '../../task/entities/task.ts';
import type { PlannedOccurrence } from '../../task/rules/occurrence-schedule.ts';
import { needsConfirmation } from '../rules/confirmation-rule.ts';
import { assertMinimumTimeReached } from './occurrence-timing.ts';

/**
 * Estados da Ocorrência (spec 001):
 * Pendente → Em andamento ⇄ Pausada → Concluída (sem confirmação)
 *                                   → Aguardando confirmação → Confirmada, ou → Pendente (pedir revisão)
 * Fim do dia sem conclusão → Não realizada.
 * "Atrasada" não é estado: é um aviso visual (ver `isLate`).
 */
export const OCCURRENCE_STATUSES = [
  'pending',
  'in-progress',
  'paused',
  'awaiting-confirmation',
  'completed',
  'confirmed',
  'not-done',
] as const;
export type OccurrenceStatus = (typeof OCCURRENCE_STATUSES)[number];

/** Estados em que a criança ainda pode concluir (e em que o fim do dia vira Não realizada). */
const OPEN_STATUSES: readonly OccurrenceStatus[] = ['pending', 'in-progress', 'paused'];

/** Quem fez uma transição; `null` no histórico quando foi o sistema (encerramento do dia). */
export interface OccurrenceActor {
  readonly role: ActorRole;
  readonly id: string;
}

export type OccurrenceEventKind =
  | 'started'
  | 'paused'
  | 'resumed'
  | 'completed'
  | 'submitted-for-confirmation'
  | 'confirmed'
  | 'review-requested'
  | 'not-done'
  | 'focus-extended'
  | 'time-up';

/** Uma linha do histórico da Ocorrência: o quê, quando e quem. */
export interface OccurrenceEvent {
  readonly kind: OccurrenceEventKind;
  readonly at: Date;
  readonly by: OccurrenceActor | null;
  readonly comment?: string;
}

/**
 * Ocorrência: uma vez concreta em que uma Tarefa acontece, num dia, para uma Criança, com estado próprio.
 * Guarda uma cópia do que valia na Tarefa naquele dia (sementes, Habilidade, forma de confirmação, horário),
 * para que editar a Tarefa não mude a Ocorrência de hoje.
 */
export interface Occurrence {
  /** Natural: uma Ocorrência por Tarefa e dia (ver `occurrenceIdOf`), o que evita duplicidade (RN06). */
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly taskId: string;
  readonly date: CalendarDate;
  readonly skill: Skill;
  readonly seeds: number;
  readonly confirmation: ConfirmationMode;
  readonly schedule: Schedule | null;
  /** Tempo da tarefa do dia; o relógio em si é calculado do histórico (ver `occurrence-timing.ts`). */
  readonly timing: TaskTiming;
  readonly status: OccurrenceStatus;
  /** Quantas vezes a criança concluiu. Muda a cada conclusão; separa um ciclo de confirmação do seguinte. */
  readonly attempt: number;
  /** Comentário do último pedido de revisão, enquanto a criança não conclui de novo. */
  readonly reviewComment: string | null;
  /** Sementes já creditadas. Só acontece uma vez, ao chegar a Concluída ou Confirmada. */
  readonly seedsCredited: boolean;
  readonly history: readonly OccurrenceEvent[];
}

/** Crédito de sementes que uma Ocorrência gera ao chegar a Concluída ou Confirmada. */
export interface OccurrenceSeedCredit {
  readonly occurrenceId: string;
  readonly familyId: string;
  readonly childId: string;
  readonly skill: Skill;
  readonly seeds: number;
  readonly at: Date;
}

/** Resultado de concluir ou confirmar: a Ocorrência e, se for a vez, o crédito de sementes. */
export interface OccurrenceOutcome {
  readonly occurrence: Occurrence;
  readonly credit: OccurrenceSeedCredit | null;
}

function fail(code: string, message: string): never {
  throw new DomainError(code, message);
}

/** O id de uma Ocorrência é a Tarefa e o dia: abrir duas vezes a mesma dá a mesma Ocorrência. */
export function occurrenceIdOf(taskId: string, date: CalendarDate): string {
  return `${taskId}@${date}`;
}

/** Abre a Ocorrência de uma Tarefa num dia, Pendente, com a definição que valia nele. */
export function openOccurrence(planned: PlannedOccurrence, familyId: string): Occurrence {
  const { definition } = planned;
  return {
    id: occurrenceIdOf(planned.taskId, planned.date),
    familyId,
    childId: planned.childId,
    taskId: planned.taskId,
    date: planned.date,
    skill: definition.skill,
    seeds: definition.seeds,
    confirmation: definition.confirmation,
    schedule: definition.schedule,
    timing: definition.timing,
    status: 'pending',
    attempt: 0,
    reviewComment: null,
    seedsCredited: false,
    history: [],
  };
}

function transition(occurrence: Occurrence, status: OccurrenceStatus, event: OccurrenceEvent): Occurrence {
  return { ...occurrence, status, history: [...occurrence.history, event] };
}

function assertStatus(occurrence: Occurrence, allowed: readonly OccurrenceStatus[], code: string, message: string): void {
  if (!allowed.includes(occurrence.status)) fail(code, message);
}

/** Começar: Pendente → Em andamento. Começar de novo o que já está em andamento não muda nada. */
export function startOccurrence(occurrence: Occurrence, by: OccurrenceActor, at: Date): Occurrence {
  if (occurrence.status === 'in-progress') return occurrence;
  assertStatus(occurrence, ['pending'], 'occurrence.cannot-start', 'Só dá para começar uma tarefa que ainda não começou.');
  return transition(occurrence, 'in-progress', { kind: 'started', at, by });
}

/** Pausar: Em andamento → Pausada. */
export function pauseOccurrence(occurrence: Occurrence, by: OccurrenceActor, at: Date): Occurrence {
  if (occurrence.status === 'paused') return occurrence;
  assertStatus(occurrence, ['in-progress'], 'occurrence.cannot-pause', 'Só dá para pausar uma tarefa em andamento.');
  return transition(occurrence, 'paused', { kind: 'paused', at, by });
}

/** Retomar: Pausada → Em andamento. */
export function resumeOccurrence(occurrence: Occurrence, by: OccurrenceActor, at: Date): Occurrence {
  if (occurrence.status === 'in-progress') return occurrence;
  assertStatus(occurrence, ['paused'], 'occurrence.cannot-resume', 'Só dá para retomar uma tarefa pausada.');
  return transition(occurrence, 'in-progress', { kind: 'resumed', at, by });
}

function creditFor(occurrence: Occurrence, at: Date): OccurrenceOutcome {
  const credited: Occurrence = { ...occurrence, seedsCredited: true };
  const { id: occurrenceId, familyId, childId, skill, seeds } = occurrence;
  return { occurrence: credited, credit: { occurrenceId, familyId, childId, skill, seeds, at } };
}

export interface CompleteParams {
  readonly by: OccurrenceActor;
  readonly at: Date;
  /** Nível atual da criança na Habilidade da Ocorrência (decide a forma "por nível"). */
  readonly childLevel: SkillLevel;
}

/**
 * Concluir ("Terminei"). Pode ser direto de Pendente (Tarefa sem tempo), de Em andamento ou de Pausada.
 * A forma de confirmação decide entre Concluída (credita as sementes) e Aguardando confirmação.
 * Com Tempo mínimo, só conclui depois que a duração inteira rodou em foco.
 * Concluir atrasada rende o mesmo valor. Concluir de novo o que já foi concluído não muda nada nem credita.
 */
export function completeOccurrence(occurrence: Occurrence, { by, at, childLevel }: CompleteParams): OccurrenceOutcome {
  if (['awaiting-confirmation', 'completed', 'confirmed'].includes(occurrence.status)) {
    return { occurrence, credit: null };
  }
  assertStatus(occurrence, OPEN_STATUSES, 'occurrence.closed', 'Este dia já terminou: a tarefa ficou como não realizada.');
  assertMinimumTimeReached(occurrence, at);
  const attempted: Occurrence = { ...occurrence, attempt: occurrence.attempt + 1, reviewComment: null };
  if (needsConfirmation(occurrence.confirmation, childLevel)) {
    return {
      occurrence: transition(attempted, 'awaiting-confirmation', { kind: 'submitted-for-confirmation', at, by }),
      credit: null,
    };
  }
  return creditFor(transition(attempted, 'completed', { kind: 'completed', at, by }), at);
}

/**
 * Confirmar: Aguardando confirmação → Confirmada, creditando as sementes. Qualquer Responsável pode confirmar.
 * Confirmar de novo uma Ocorrência já confirmada não muda nada nem credita (idempotente).
 */
export function confirmOccurrence(occurrence: Occurrence, by: OccurrenceActor, at: Date): OccurrenceOutcome {
  if (occurrence.status === 'confirmed') return { occurrence, credit: null };
  assertStatus(
    occurrence,
    ['awaiting-confirmation'],
    'occurrence.not-awaiting-confirmation',
    'Esta tarefa não está aguardando confirmação.',
  );
  return creditFor(transition(occurrence, 'confirmed', { kind: 'confirmed', at, by }), at);
}

/** Pedir revisão: Aguardando confirmação → Pendente, com o comentário do Responsável e sem perda de nada. */
export function requestReview(occurrence: Occurrence, by: OccurrenceActor, comment: string, at: Date): Occurrence {
  const text = comment.trim();
  if (text === '') fail('occurrence.review-comment-required', 'Escreva um comentário para a criança saber o que revisar.');
  assertStatus(
    occurrence,
    ['awaiting-confirmation'],
    'occurrence.not-awaiting-confirmation',
    'Esta tarefa não está aguardando confirmação.',
  );
  const reviewed: Occurrence = { ...occurrence, reviewComment: text };
  return transition(reviewed, 'pending', { kind: 'review-requested', at, by, comment: text });
}

/**
 * Encerramento do dia: o que não foi concluído vira Não realizada, um estado neutro que não tira nada.
 * O que aguarda confirmação continua aguardando (a criança concluiu), e o que já terminou fica como está.
 */
export function closeOccurrenceDay(occurrence: Occurrence, at: Date): Occurrence {
  if (!OPEN_STATUSES.includes(occurrence.status)) return occurrence;
  return transition(occurrence, 'not-done', { kind: 'not-done', at, by: null });
}

/**
 * Atrasada: aviso visual quando o horário da Tarefa passou e a Ocorrência ainda pode ser concluída.
 * Não muda estado nem valor.
 */
export function isLate(occurrence: Occurrence, now: Date): boolean {
  if (!occurrence.schedule || !OPEN_STATUSES.includes(occurrence.status)) return false;
  const today = toSaoPauloDate(now);
  if (occurrence.date !== today) return occurrence.date < today;
  return toSaoPauloTime(now) > occurrence.schedule.end;
}
