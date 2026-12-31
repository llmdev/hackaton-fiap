import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import {
  countDoneBlocks,
  type FocusBlock,
  focusBlockOptions,
  GUIDED_BREAK_MINUTES,
} from '../../../domain/focus/entities/focus-block.ts';
import { toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import type { ChildAges } from '../ports/child-ages.ts';
import { type FocusBlockDeps, recentFocusBlocks } from './focus-blocks.ts';

/** O que a tela da Sessão de foco mostra ao abrir. */
export interface MyFocusSession {
  /** Os 3 tamanhos de bloco, em minutos, que a idade da criança permite. */
  readonly options: readonly [number, number, number];
  /** Blocos feitos hoje (America/Sao_Paulo); zera à meia-noite. */
  readonly doneToday: number;
  /** O bloco que ainda está rodando (a criança saiu e voltou), ou `null`. */
  readonly running: FocusBlock | null;
  /** Duração da pausa guiada entre os blocos. */
  readonly breakMinutes: number;
  /** Fonte do relógio: o app interpola o bloco em andamento a partir daqui. */
  readonly serverNow: Date;
}

export interface GetMyFocusSessionDeps extends FocusBlockDeps {
  readonly childAges: ChildAges;
}

/** A criança abre a Sessão de foco: tamanhos da idade, blocos do dia e o bloco em andamento. Só lê. */
export async function getMyFocusSessionUseCase(deps: GetMyFocusSessionDeps, actor: Actor): Promise<MyFocusSession> {
  assertChild(actor);
  const now = deps.clock.now();
  const today = toSaoPauloDate(now);
  const age = await deps.childAges.ageOf(actor.id, today);
  const blocks = (await recentFocusBlocks(deps, actor.id, now)).filter((block) => block.familyId === actor.familyId);
  const running = blocks
    .filter((block) => block.status === 'running')
    .reduce<FocusBlock | null>((latest, block) => (!latest || block.startedAt > latest.startedAt ? block : latest), null);
  return {
    options: focusBlockOptions(age),
    doneToday: countDoneBlocks(blocks, today),
    running,
    breakMinutes: GUIDED_BREAK_MINUTES,
    serverNow: now,
  };
}
