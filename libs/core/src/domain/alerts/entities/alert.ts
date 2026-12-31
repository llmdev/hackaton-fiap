import { DomainError } from '../../shared/domain-error.ts';

/**
 * Alerta da central (spec 002, Alertas; RF08, RF18). É da Família: todos os Responsáveis veem os mesmos,
 * e ele se resolve sozinho quando qualquer Responsável faz a ação correspondente (CA-002-10).
 *
 * O assunto diz sobre o que é o Alerta e carrega o que a central mostra. A Família tem no máximo um
 * Alerta aberto por assunto: o mesmo fato de novo atualiza o aberto em vez de criar outro.
 */
export type AlertSubject =
  /** Pedido de ajuda aberto (spec 004), ligado ou não a uma Ocorrência. */
  | { readonly kind: 'help-requested'; readonly helpRequestId: string; readonly occurrenceId: string | null }
  /** Ocorrência aguardando confirmação de um Responsável (spec 001). */
  | { readonly kind: 'awaiting-confirmation'; readonly occurrenceId: string; readonly taskId: string }
  /** Pedido de troca aguardando aprovação. */
  | { readonly kind: 'exchange-requested'; readonly exchangeRequestId: string; readonly rewardName: string; readonly seeds: number }
  /** Login por padrão pausado depois de 5 erros (ADR-0017, ADR-0030). Um por Criança. */
  | { readonly kind: 'pattern-locked'; readonly lockedUntil: Date }
  /** Mensagem nova da Criança na Conversa dela (spec 004). Um por Criança. */
  | { readonly kind: 'new-message'; readonly lastMessageId: string }
  /** Tempo máximo de uma Tarefa acabou (spec 001, CA-001-25). */
  | { readonly kind: 'time-up'; readonly occurrenceId: string; readonly taskId: string; readonly limitMinutes: number };

export type AlertKind = AlertSubject['kind'];

export const ALERT_KINDS: readonly AlertKind[] = [
  'help-requested',
  'awaiting-confirmation',
  'exchange-requested',
  'pattern-locked',
  'new-message',
  'time-up',
];

/** Como o Alerta foi resolvido: pela ação correspondente (automático) ou dispensado na central. */
export type AlertResolutionVia = 'action' | 'manual';

export interface AlertResolution {
  /** Id do Responsável que agiu. */
  readonly by: string;
  readonly at: Date;
  readonly via: AlertResolutionVia;
}

export interface Alert {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly subject: AlertSubject;
  /** Chave do assunto (ver `alertSubjectKey`): não há dois Alertas abertos com a mesma na Família. */
  readonly subjectKey: string;
  readonly createdAt: Date;
  /** Última vez que o fato aconteceu: o mesmo assunto repetido atualiza aqui e soma em `count`. */
  readonly lastEventAt: Date;
  readonly count: number;
  /** `null` enquanto está aberto. */
  readonly resolution: AlertResolution | null;
}

/**
 * O que identifica o assunto. Ajuda, confirmação, troca e tempo esgotado são de um registro (pedido,
 * Ocorrência, Pedido de troca); login pausado e mensagem nova são da Criança.
 */
export function alertSubjectKey(childId: string, subject: AlertSubject): string {
  switch (subject.kind) {
    case 'help-requested':
      return `help-requested:${subject.helpRequestId}`;
    case 'awaiting-confirmation':
      return `awaiting-confirmation:${subject.occurrenceId}`;
    case 'exchange-requested':
      return `exchange-requested:${subject.exchangeRequestId}`;
    case 'time-up':
      return `time-up:${subject.occurrenceId}`;
    case 'pattern-locked':
      return `pattern-locked:${childId}`;
    case 'new-message':
      return `new-message:${childId}`;
  }
}

export function isAlertOpen(alert: Alert): boolean {
  return alert.resolution === null;
}

export interface RaiseAlertInput {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly subject: AlertSubject;
  readonly at: Date;
}

/**
 * Um fato pede Alerta. Sem Alerta aberto do mesmo assunto, abre um novo. Com um aberto, não duplica:
 * atualiza o assunto (ex.: até quando o login ficou pausado, a última mensagem), a data e a contagem,
 * mantendo o id. Um Alerta já resolvido não é reaberto: o chamador passa só o aberto.
 */
export function raiseAlert(open: Alert | null, input: RaiseAlertInput): Alert {
  const subjectKey = alertSubjectKey(input.childId, input.subject);
  if (!open) {
    return {
      id: input.id,
      familyId: input.familyId,
      childId: input.childId,
      subject: input.subject,
      subjectKey,
      createdAt: input.at,
      lastEventAt: input.at,
      count: 1,
      resolution: null,
    };
  }
  if (!isAlertOpen(open)) throw new DomainError('alert.already-resolved', 'Este alerta já foi resolvido.');
  if (open.familyId !== input.familyId || open.subjectKey !== subjectKey) {
    throw new DomainError('alert.subject-mismatch', 'O fato não é do mesmo assunto do alerta aberto.');
  }
  return { ...open, subject: input.subject, lastEventAt: input.at, count: open.count + 1 };
}

/**
 * Resolve o Alerta para todos. Vale a primeira resolução: resolver de novo devolve o mesmo Alerta, com
 * quem resolveu primeiro, porque dois Responsáveis podem agir quase ao mesmo tempo.
 */
export function resolveAlert(alert: Alert, resolution: AlertResolution): Alert {
  if (!isAlertOpen(alert)) return alert;
  return { ...alert, resolution };
}

/** Selo do menu: quantos Alertas estão abertos. */
export function countOpenAlerts(alerts: readonly Alert[]): number {
  return alerts.filter(isAlertOpen).length;
}

/** Ordem da central: abertos primeiro; dentro de cada grupo, o fato mais recente primeiro. */
export function sortAlerts(alerts: readonly Alert[]): Alert[] {
  return [...alerts].sort((a, b) => {
    const openFirst = Number(isAlertOpen(b)) - Number(isAlertOpen(a));
    if (openFirst !== 0) return openFirst;
    return b.lastEventAt.getTime() - a.lastEventAt.getTime() || a.id.localeCompare(b.id);
  });
}
