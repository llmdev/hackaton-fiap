import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { countDoneBlocks, endFocusBlock, type FocusBlock, startFocusBlock } from '../../../domain/focus/entities/focus-block.ts';
import { addDays, toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { ChildAges } from '../ports/child-ages.ts';
import type { FocusBlockRepository } from '../ports/focus-block-repository.ts';

export interface FocusBlockDeps {
  readonly focusBlocks: FocusBlockRepository;
  readonly clock: Clock;
}

/** Blocos de ontem e de hoje: um bloco que começa antes da meia-noite pode terminar depois. */
async function recentBlocks(deps: Pick<FocusBlockDeps, 'focusBlocks'>, childId: string, now: Date): Promise<FocusBlock[]> {
  const today = toSaoPauloDate(now);
  return deps.focusBlocks.listByChild(childId, addDays(today, -1), today);
}

export interface StartFocusBlockDeps extends FocusBlockDeps {
  readonly ids: IdGenerator;
  readonly childAges: ChildAges;
}

export interface StartFocusBlockCommand {
  readonly actor: Actor;
  readonly minutes: number;
}

/**
 * A criança começa um Bloco de foco do tamanho escolhido. Um bloco que ainda estava rodando (a criança
 * saiu sem terminar) é terminado antes, e só conta se o relógio dele rodou inteiro.
 */
export async function startFocusBlockUseCase(deps: StartFocusBlockDeps, command: StartFocusBlockCommand): Promise<FocusBlock> {
  const { actor, minutes } = command;
  assertChild(actor);
  const now = deps.clock.now();
  const age = await deps.childAges.ageOf(actor.id, toSaoPauloDate(now));
  const block = startFocusBlock({ id: deps.ids.next(), familyId: actor.familyId, childId: actor.id, age, minutes, at: now });
  for (const running of (await recentBlocks(deps, actor.id, now)).filter((b) => b.status === 'running')) {
    await deps.focusBlocks.save(endFocusBlock(running, now));
  }
  await deps.focusBlocks.save(block);
  return block;
}

export interface EndFocusBlockCommand {
  readonly actor: Actor;
  readonly blockId: string;
}

/** A criança termina (ou interrompe) um bloco: conta como feito só se o relógio rodou inteiro. */
export async function endFocusBlockUseCase(deps: FocusBlockDeps, command: EndFocusBlockCommand): Promise<FocusBlock> {
  const { actor, blockId } = command;
  assertChild(actor);
  const block = await deps.focusBlocks.findById(blockId);
  if (!block || block.childId !== actor.id || block.familyId !== actor.familyId) {
    throw new DomainError('focus.block-not-found', 'Bloco de foco não encontrado.');
  }
  const ended = endFocusBlock(block, deps.clock.now());
  if (ended !== block) await deps.focusBlocks.save(ended);
  return ended;
}

export interface CountFocusBlocksDeps extends FocusBlockDeps {
  readonly children: ChildDirectory;
}

export interface CountFocusBlocksCommand {
  readonly actor: Actor;
  readonly childId: string;
}

/**
 * Quantos Blocos de foco a criança fez hoje (America/Sao_Paulo); zera à meia-noite.
 * A própria criança vê os seus; os Responsáveis veem o de qualquer criança da Família, no painel.
 */
export async function countFocusBlocksTodayUseCase(deps: CountFocusBlocksDeps, command: CountFocusBlocksCommand): Promise<number> {
  const { actor, childId } = command;
  if (actor.role === 'crianca') {
    if (actor.id !== childId) throw new DomainError('access.child-only', 'Só a criança pode ver os próprios blocos de foco.');
  } else if (!(await deps.children.listChildIds(actor.familyId)).includes(childId)) {
    throw new DomainError('access.other-family', 'Esta criança é de outra família.');
  }
  return countDoneBlocksToday(deps, childId, deps.clock.now());
}

/**
 * Blocos feitos hoje (America/Sao_Paulo) por uma criança, sem checar quem pergunta: quem chama já
 * garantiu o acesso (a contagem acima, o painel semanal do Responsável).
 */
export async function countDoneBlocksToday(deps: Pick<FocusBlockDeps, 'focusBlocks'>, childId: string, now: Date): Promise<number> {
  return countDoneBlocks(await recentBlocks(deps, childId, now), toSaoPauloDate(now));
}
