import { type CalendarDate, toSaoPauloDate } from '../../shared/calendar-date.ts';
import { DomainError } from '../../shared/domain-error.ts';

/**
 * Bloco de foco de uma Sessão de foco (spec 001): um Pomodoro livre, sem Tarefa. A Sessão é só a
 * sequência de blocos da criança, com pausas guiadas entre eles, então o que se guarda é o bloco.
 * Não rende sementes; os Responsáveis veem quantos blocos a criança fez no dia.
 */
export const FOCUS_BLOCK_STATUSES = ['running', 'done', 'interrupted'] as const;
export type FocusBlockStatus = (typeof FOCUS_BLOCK_STATUSES)[number];

export interface FocusBlock {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  readonly minutes: number;
  readonly startedAt: Date;
  readonly status: FocusBlockStatus;
  /** Quando o bloco terminou (feito ou interrompido); `null` enquanto roda. */
  readonly endedAt: Date | null;
}

/** Pausa guiada entre os blocos (respiração ou alongamento curto). */
export const GUIDED_BREAK_MINUTES = 5;

const MINUTE_MS = 60 * 1000;

/** Os 3 tamanhos de bloco que a criança pode escolher, conforme a idade. */
export function focusBlockOptions(age: number): readonly [number, number, number] {
  if (age <= 9) return [5, 10, 15];
  if (age <= 13) return [10, 15, 25];
  return [15, 25, 40];
}

function fail(code: string, message: string): never {
  throw new DomainError(code, message);
}

export interface StartFocusBlockParams {
  readonly id: string;
  readonly familyId: string;
  readonly childId: string;
  /** Idade da criança em anos, que decide os tamanhos possíveis. */
  readonly age: number;
  readonly minutes: number;
  readonly at: Date;
}

/** Começa um bloco do tamanho escolhido, se ele é uma das opções da idade. */
export function startFocusBlock({ id, familyId, childId, age, minutes, at }: StartFocusBlockParams): FocusBlock {
  if (!focusBlockOptions(age).includes(minutes)) {
    fail('focus.block-size-invalid', 'Escolha um dos tamanhos de bloco da sua idade.');
  }
  return { id, familyId, childId, minutes, startedAt: at, status: 'running', endedAt: null };
}

/**
 * Termina o bloco: conta como feito só se o relógio rodou inteiro; antes disso, fica interrompido.
 * Terminar de novo um bloco que já terminou não muda nada.
 */
export function endFocusBlock(block: FocusBlock, at: Date): FocusBlock {
  if (block.status !== 'running') return block;
  const complete = at.getTime() - block.startedAt.getTime() >= block.minutes * MINUTE_MS;
  return { ...block, status: complete ? 'done' : 'interrupted', endedAt: at };
}

/** Blocos feitos num dia de America/Sao_Paulo: a contagem zera à meia-noite. */
export function countDoneBlocks(blocks: readonly FocusBlock[], date: CalendarDate): number {
  return blocks.filter((block) => block.status === 'done' && block.endedAt && toSaoPauloDate(block.endedAt) === date).length;
}
