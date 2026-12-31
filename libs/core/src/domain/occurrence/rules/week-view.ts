import { type Period, PERIODS } from '../../task/entities/task.ts';
import type { Occurrence, OccurrenceStatus } from '../entities/occurrence.ts';

// Regras do painel semanal do Responsável (RF04): o que conta como feito, o progresso do dia e da semana,
// e o agrupamento por período. A montagem dos itens de cada dia é a mesma do "Meu dia" (`buildDayItems`).

/** Estados em que a Tarefa conta como feita no progresso: concluída sem confirmação ou já confirmada. */
export const DONE_STATUSES: readonly OccurrenceStatus[] = ['completed', 'confirmed'];

export function isDone(status: OccurrenceStatus): boolean {
  return DONE_STATUSES.includes(status);
}

/**
 * Progresso de um dia ou de uma semana ("3 de 5"). Conta só Ocorrências: Compromissos da agenda
 * não entram (spec 003). O que aguarda confirmação ainda não é feito, mas é mostrado à parte.
 */
export interface Progress {
  readonly done: number;
  readonly awaiting: number;
  readonly total: number;
}

export const EMPTY_PROGRESS: Progress = { done: 0, awaiting: 0, total: 0 };

export function progressOf(items: readonly { readonly status: OccurrenceStatus }[]): Progress {
  return {
    done: items.filter((item) => isDone(item.status)).length,
    awaiting: items.filter((item) => item.status === 'awaiting-confirmation').length,
    total: items.length,
  };
}

/** Soma progressos (os dias de uma semana). */
export function sumProgress(list: readonly Progress[]): Progress {
  return list.reduce(
    (sum, progress) => ({
      done: sum.done + progress.done,
      awaiting: sum.awaiting + progress.awaiting,
      total: sum.total + progress.total,
    }),
    EMPTY_PROGRESS,
  );
}

/** Os itens de um período do dia, na ordem em que chegaram. */
export interface PeriodGroup<T> {
  readonly period: Period;
  readonly items: readonly T[];
}

/** Agrupa os itens nos três períodos, sempre na ordem manhã, tarde e noite (período vazio fica com lista vazia). */
export function groupByPeriod<T extends { readonly period: Period }>(items: readonly T[]): PeriodGroup<T>[] {
  return PERIODS.map((period) => ({ period, items: items.filter((item) => item.period === period) }));
}

/** Quando a criança mandou para confirmação pela última vez; `null` se a Ocorrência não aguarda confirmação. */
export function awaitingSince(occurrence: Occurrence): Date | null {
  if (occurrence.status !== 'awaiting-confirmation') return null;
  const submitted = occurrence.history.filter((event) => event.kind === 'submitted-for-confirmation').at(-1);
  return submitted?.at ?? null;
}
