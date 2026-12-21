import { DomainError } from '../../shared/domain-error.ts';
import type { Occurrence, OccurrenceActor, OccurrenceEventKind, OccurrenceStatus } from './occurrence.ts';

/**
 * Tempo da tarefa na Ocorrência (spec 001, "Tempo da tarefa e Modo Foco"). O relógio não é guardado:
 * é calculado do histórico. Ele roda de "começou" ou "retomou" até "pausou", "concluiu" ou o fim do dia,
 * então pausar para o relógio e sair do Modo Foco e voltar no mesmo dia continua de onde parou.
 */

const MINUTE_MS = 60 * 1000;
/** "Mais tempo" no fim do relógio de uma Tarefa guiada soma 5 minutos. */
export const EXTRA_FOCUS_MINUTES = 5;

const CLOCK_STARTS: readonly OccurrenceEventKind[] = ['started', 'resumed'];
const CLOCK_STOPS: readonly OccurrenceEventKind[] = ['paused', 'completed', 'submitted-for-confirmation', 'not-done'];
const RUNNING_STATUSES: readonly OccurrenceStatus[] = ['in-progress', 'paused'];

/** Quanto o relógio da Ocorrência já rodou, em milissegundos, contando o trecho em andamento até `now`. */
export function focusedMilliseconds(occurrence: Occurrence, now: Date): number {
  let total = 0;
  let since: Date | null = null;
  for (const event of occurrence.history) {
    if (CLOCK_STARTS.includes(event.kind)) {
      since ??= event.at;
    } else if (CLOCK_STOPS.includes(event.kind) && since) {
      total += event.at.getTime() - since.getTime();
      since = null;
    }
  }
  if (since && occurrence.status === 'in-progress') total += Math.max(0, now.getTime() - since.getTime());
  return total;
}

/** O relógio que a tela mostra: a duração (Tarefa guiada, com o "mais tempo") ou o limite (tempo máximo). */
export interface OccurrenceClock {
  readonly kind: 'guided' | 'max';
  readonly totalMs: number;
  readonly elapsedMs: number;
  readonly remainingMs: number;
  readonly running: boolean;
  /** O relógio chegou ao fim: na guiada, a tela pergunta "Terminou ou quer mais tempo?"; no máximo, avisa. */
  readonly finished: boolean;
}

function countEvents(occurrence: Occurrence, kind: OccurrenceEventKind): number {
  return occurrence.history.filter((event) => event.kind === kind).length;
}

/** O relógio da Ocorrência agora, ou `null` se a Tarefa é sem tempo. */
export function occurrenceClock(occurrence: Occurrence, now: Date): OccurrenceClock | null {
  const { timing } = occurrence;
  if (timing.kind === 'none') return null;
  const minutes =
    timing.kind === 'guided'
      ? timing.durationMinutes + EXTRA_FOCUS_MINUTES * countEvents(occurrence, 'focus-extended')
      : timing.limitMinutes;
  const totalMs = minutes * MINUTE_MS;
  const elapsedMs = focusedMilliseconds(occurrence, now);
  return {
    kind: timing.kind,
    totalMs,
    elapsedMs,
    remainingMs: Math.max(0, totalMs - elapsedMs),
    running: occurrence.status === 'in-progress',
    finished: elapsedMs >= totalMs,
  };
}

/** Recusa de concluir uma Tarefa com Tempo mínimo antes da hora; diz quanto falta para a tela mostrar. */
export class MinimumTimeNotReachedError extends DomainError {
  readonly remainingSeconds: number;

  constructor(remainingMs: number) {
    const remainingSeconds = Math.ceil(remainingMs / 1000);
    super(
      'occurrence.minimum-time-not-reached',
      `Ainda faltam ${Math.ceil(remainingSeconds / 60)} min de foco para concluir esta tarefa.`,
    );
    this.name = 'MinimumTimeNotReachedError';
    this.remainingSeconds = remainingSeconds;
  }
}

/**
 * Tempo mínimo: numa Tarefa guiada com a opção marcada, concluir só depois que a duração inteira rodou
 * em foco. O "mais tempo" não aumenta o mínimo. Sem a opção, ou sem ser guiada, não há o que conferir.
 */
export function assertMinimumTimeReached(occurrence: Occurrence, at: Date): void {
  const { timing } = occurrence;
  if (timing.kind !== 'guided' || !timing.minimumTime) return;
  const remainingMs = timing.durationMinutes * MINUTE_MS - focusedMilliseconds(occurrence, at);
  if (remainingMs > 0) throw new MinimumTimeNotReachedError(remainingMs);
}

function fail(code: string, message: string): never {
  throw new DomainError(code, message);
}

function assertRunning(occurrence: Occurrence): void {
  if (!RUNNING_STATUSES.includes(occurrence.status)) {
    fail('occurrence.clock-not-running', 'O relógio desta tarefa não está rodando.');
  }
}

/** "Mais tempo": quando o relógio de uma Tarefa guiada chega ao fim, soma 5 minutos a ele. */
export function extendFocus(occurrence: Occurrence, by: OccurrenceActor, at: Date): Occurrence {
  if (occurrence.timing.kind !== 'guided') fail('occurrence.not-guided', 'Só uma tarefa guiada tem "mais tempo".');
  assertRunning(occurrence);
  if (!occurrenceClock(occurrence, at)?.finished) {
    fail('occurrence.clock-not-finished', 'Dá para pedir mais tempo quando o relógio chegar ao fim.');
  }
  return { ...occurrence, history: [...occurrence.history, { kind: 'focus-extended', at, by }] };
}

/** Alerta "tempo esgotado" aos Responsáveis (evento de domínio). Não mexe no saldo nem bloqueia nada. */
export interface TimeUpAlert {
  readonly occurrenceId: string;
  readonly familyId: string;
  readonly childId: string;
  readonly taskId: string;
  readonly limitMinutes: number;
  readonly at: Date;
}

export interface TimeUpOutcome {
  readonly occurrence: Occurrence;
  /** `null` quando o tempo esgotado já tinha sido registrado: o Alerta sai uma vez só. */
  readonly alert: TimeUpAlert | null;
}

/**
 * Tempo máximo: quando o limite acaba, registra no histórico e gera o Alerta "tempo esgotado". A criança
 * vê o aviso pelo relógio (`finished`). Nenhum estado muda, nada é bloqueado e nenhuma semente é tirada.
 */
export function registerTimeUp(occurrence: Occurrence, at: Date): TimeUpOutcome {
  const { timing } = occurrence;
  if (timing.kind !== 'max') fail('occurrence.no-time-limit', 'Esta tarefa não tem tempo máximo.');
  if (countEvents(occurrence, 'time-up') > 0) return { occurrence, alert: null };
  assertRunning(occurrence);
  if (!occurrenceClock(occurrence, at)?.finished) fail('occurrence.time-not-up', 'O tempo desta tarefa ainda não acabou.');
  const { id: occurrenceId, familyId, childId, taskId } = occurrence;
  return {
    occurrence: { ...occurrence, history: [...occurrence.history, { kind: 'time-up', at, by: null }] },
    alert: { occurrenceId, familyId, childId, taskId, limitMinutes: timing.limitMinutes, at },
  };
}
