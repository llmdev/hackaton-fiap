import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import {
  type Occurrence,
  type OccurrenceActor,
  pauseOccurrence,
  resumeOccurrence,
  startOccurrence,
} from '../../../domain/occurrence/entities/occurrence.ts';
import { extendFocus } from '../../../domain/occurrence/entities/occurrence-timing.ts';
import { toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import type { Clock } from '../../ports/clock.ts';
import { type FindOrOpenDeps, findOrOpenOccurrence } from './find-occurrence.ts';

/** A criança age sobre a Ocorrência de hoje de uma das suas Tarefas. */
export interface OccurrenceProgressCommand {
  readonly actor: Actor;
  readonly taskId: string;
}

export interface OccurrenceProgressDeps extends FindOrOpenDeps {
  readonly clock: Clock;
}

type Step = (occurrence: Occurrence, by: OccurrenceActor, at: Date) => Occurrence;

async function applyStep(deps: OccurrenceProgressDeps, command: OccurrenceProgressCommand, step: Step): Promise<Occurrence> {
  const { actor, taskId } = command;
  assertChild(actor);
  const now = deps.clock.now();
  const current = await findOrOpenOccurrence(deps, {
    familyId: actor.familyId,
    childId: actor.id,
    taskId,
    date: toSaoPauloDate(now),
  });
  const next = step(current, actor, now);
  if (next !== current) await deps.occurrences.save(next);
  return next;
}

/** "Começar": Pendente → Em andamento. */
export function startOccurrenceUseCase(deps: OccurrenceProgressDeps, command: OccurrenceProgressCommand): Promise<Occurrence> {
  return applyStep(deps, command, startOccurrence);
}

/** "Pausar": Em andamento → Pausada. */
export function pauseOccurrenceUseCase(deps: OccurrenceProgressDeps, command: OccurrenceProgressCommand): Promise<Occurrence> {
  return applyStep(deps, command, pauseOccurrence);
}

/** "Retomar": Pausada → Em andamento. */
export function resumeOccurrenceUseCase(deps: OccurrenceProgressDeps, command: OccurrenceProgressCommand): Promise<Occurrence> {
  return applyStep(deps, command, resumeOccurrence);
}

/** "Mais tempo": no fim do relógio de uma Tarefa guiada, soma 5 minutos. */
export function extendFocusUseCase(deps: OccurrenceProgressDeps, command: OccurrenceProgressCommand): Promise<Occurrence> {
  return applyStep(deps, command, extendFocus);
}
