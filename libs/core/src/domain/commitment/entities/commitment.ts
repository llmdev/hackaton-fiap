import { calendarDate, type CalendarDate, type Weekday } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';
import { normalizeWeekdays, occursOn } from '../../task/entities/recurrence.ts';
import { isTimeOfDay, PERIODS, type Period } from '../../task/entities/task.ts';

export const COMMITMENT_TYPES = ['exam', 'due', 'event'] as const;
/** Tipo do Compromisso, lista fixa: Prova (`exam`), Entrega (`due`) e Evento (`event`). */
export type CommitmentType = (typeof COMMITMENT_TYPES)[number];

export const COMMITMENT_TITLE_MAX = 80;
export const COMMITMENT_NOTE_MAX = 280;

/** Para quem é o Compromisso: a Família toda (inclusive Crianças cadastradas depois) ou as Crianças escolhidas. */
export type CommitmentAudience =
  | { readonly kind: 'family' }
  | { readonly kind: 'children'; readonly childIds: readonly string[] };

/**
 * Repetição a partir da data do Compromisso: data única (padrão) ou toda semana nos dias escolhidos,
 * com data de término opcional (inclusive). Sem exceções numa data da série (spec 003).
 */
export type CommitmentRepeat =
  | { readonly kind: 'once' }
  | { readonly kind: 'weekly'; readonly weekdays: readonly Weekday[]; readonly until: CalendarDate | null };

/** Horário opcional: início em "HH:MM" e fim opcional, depois do início. */
export interface CommitmentTime {
  readonly start: string;
  readonly end: string | null;
}

/** O que o Responsável define ao cadastrar um Compromisso. */
export interface CommitmentDefinition {
  readonly type: CommitmentType;
  readonly title: string;
  readonly note: string | null;
  /** Data do Compromisso; na repetição semanal, o primeiro dia da série. */
  readonly date: CalendarDate;
  readonly repeat: CommitmentRepeat;
  readonly period: Period;
  readonly time: CommitmentTime | null;
  readonly audience: CommitmentAudience;
}

/** Entrada de criação: observação, repetição e horário são opcionais. */
export type CommitmentInput = Pick<CommitmentDefinition, 'type' | 'title' | 'date' | 'period' | 'audience'> &
  Partial<Pick<CommitmentDefinition, 'note' | 'repeat' | 'time'>>;

export type CommitmentChanges = Partial<CommitmentDefinition>;

/**
 * Compromisso: item informativo da agenda (Prova, Entrega ou Evento). Um registro só para todas as
 * Crianças do alcance, sem estado nem histórico: editar muda todas as datas e excluir apaga de vez.
 * Nunca dá nem tira Sementes, nunca vira Tarefa nem Ocorrência.
 */
export interface Commitment extends CommitmentDefinition {
  readonly id: string;
  readonly familyId: string;
}

function fail(code: string, message: string): never {
  throw new DomainError(code, message);
}

function validateRepeat(repeat: CommitmentRepeat, date: CalendarDate): CommitmentRepeat {
  if (repeat.kind === 'once') return repeat;
  const weekdays = normalizeWeekdays(repeat.weekdays);
  if (!weekdays) fail('commitment.repeat-invalid', 'Escolha pelo menos um dia da semana válido.');
  const until = repeat.until === null ? null : calendarDate(repeat.until);
  if (until !== null && until < date) {
    fail('commitment.repeat-invalid', 'A data de término precisa ser depois da data do compromisso.');
  }
  return { kind: 'weekly', weekdays, until };
}

function validateTime(time: CommitmentTime | null): CommitmentTime | null {
  if (time === null) return null;
  const end = time.end ?? null;
  if (!isTimeOfDay(time.start) || (end !== null && (!isTimeOfDay(end) || end <= time.start))) {
    fail('commitment.time-invalid', 'O horário precisa de início em HH:MM e, se tiver fim, o fim depois do início.');
  }
  return { start: time.start, end };
}

function validateAudience(audience: CommitmentAudience): CommitmentAudience {
  if (audience.kind === 'family') return audience;
  const childIds = [...new Set(audience.childIds)];
  if (childIds.length === 0) fail('commitment.audience-empty', 'Escolha a Família toda ou pelo menos uma criança.');
  return { kind: 'children', childIds };
}

function validateDefinition(definition: CommitmentDefinition): CommitmentDefinition {
  if (!(COMMITMENT_TYPES as readonly string[]).includes(definition.type)) {
    fail('commitment.type-invalid', 'Escolha Prova, Entrega ou Evento.');
  }
  const title = definition.title.trim();
  if (title === '') fail('commitment.title-required', 'O compromisso precisa de um título.');
  if (title.length > COMMITMENT_TITLE_MAX) {
    fail('commitment.title-too-long', `Use até ${COMMITMENT_TITLE_MAX} caracteres no título.`);
  }
  const note = definition.note?.trim() || null;
  if (note !== null && note.length > COMMITMENT_NOTE_MAX) {
    fail('commitment.note-too-long', `Use até ${COMMITMENT_NOTE_MAX} caracteres na observação.`);
  }
  const date = calendarDate(definition.date);
  if (!(PERIODS as readonly string[]).includes(definition.period)) {
    fail('commitment.period-invalid', 'Escolha manhã, tarde ou noite.');
  }
  return {
    type: definition.type,
    title,
    note,
    date,
    repeat: validateRepeat(definition.repeat, date),
    period: definition.period,
    time: validateTime(definition.time),
    audience: validateAudience(definition.audience),
  };
}

export interface CreateCommitmentParams {
  readonly id: string;
  readonly familyId: string;
  readonly input: CommitmentInput;
}

/** Cria o Compromisso. Data no passado é aceita, sem aviso (Decisões da validação, item 11). */
export function createCommitment({ id, familyId, input }: CreateCommitmentParams): Commitment {
  const definition = validateDefinition({
    ...input,
    note: input.note ?? null,
    repeat: input.repeat ?? { kind: 'once' },
    time: input.time ?? null,
  });
  return { id, familyId, ...definition };
}

/** Edita o Compromisso: como não há estado, a mudança vale para todas as datas, passadas e futuras. */
export function reviseCommitment(commitment: Commitment, changes: CommitmentChanges): Commitment {
  const { id, familyId, ...current } = commitment;
  return { id, familyId, ...validateDefinition({ ...current, ...changes }) };
}

/** Crianças escolhidas no alcance; vazio quando é da Família toda. */
export function chosenChildIds(commitment: Commitment): readonly string[] {
  return commitment.audience.kind === 'children' ? commitment.audience.childIds : [];
}

/** O Compromisso é para a Criança: Família toda (inclusive quem entrou depois) ou ela foi escolhida. */
export function isForChild(commitment: Commitment, childId: string): boolean {
  return commitment.audience.kind === 'family' || commitment.audience.childIds.includes(childId);
}

/** O Compromisso acontece na data: a data única, ou um dos dias da semana entre a data e o término. */
export function commitmentOccursOn(commitment: Commitment, date: CalendarDate): boolean {
  const { repeat } = commitment;
  if (repeat.kind === 'once') return commitment.date === date;
  if (date < commitment.date || (repeat.until !== null && date > repeat.until)) return false;
  return occursOn({ kind: 'weekly', weekdays: repeat.weekdays }, date);
}

/**
 * Tira a Criança excluída do Compromisso (CA-003-10). Devolve `null` quando ele fica sem nenhuma
 * Criança e deve ser apagado; o da Família toda continua igual, para as outras Crianças.
 */
export function withoutChild(commitment: Commitment, childId: string): Commitment | null {
  if (commitment.audience.kind === 'family' || !commitment.audience.childIds.includes(childId)) return commitment;
  const childIds = commitment.audience.childIds.filter((id) => id !== childId);
  return childIds.length === 0 ? null : { ...commitment, audience: { kind: 'children', childIds } };
}
