import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import type { Period } from '../../../domain/task/entities/task.ts';

/**
 * Tipos de Compromisso (spec 003): Prova (`exam`), Entrega (`due`) e Evento (`event`). Espelha a lista da
 * agenda escolar (#24) sem depender dela: o painel só mostra, não interpreta o Compromisso.
 */
export const AGENDA_ENTRY_TYPES = ['exam', 'due', 'event'] as const;
export type AgendaEntryType = (typeof AGENDA_ENTRY_TYPES)[number];

/** Um Compromisso numa data da agenda da criança, como o painel semanal o desenha. */
export interface AgendaEntry {
  readonly id: string;
  readonly date: CalendarDate;
  readonly type: AgendaEntryType;
  readonly title: string;
  readonly period: Period;
  /** Sem horário, o Compromisso vai para a linha "Dia todo"; sem fim, o bloco tem 30 minutos. */
  readonly time: { readonly start: string; readonly end: string | null } | null;
}

/**
 * Ponto de extensão do painel semanal para os Compromissos da agenda escolar (#24). É opcional: sem ela,
 * o painel não traz o campo `agenda`. Quem implementa devolve só o que é da Família e da criança
 * (os da Família toda e os em que ela foi escolhida), já na ordem da linha do tempo.
 */
export interface WeeklyAgenda {
  listForChild(familyId: string, childId: string, from: CalendarDate, to: CalendarDate): Promise<AgendaEntry[]>;
}
