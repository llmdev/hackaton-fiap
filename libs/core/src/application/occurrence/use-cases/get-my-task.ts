import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { isLate, type Occurrence, occurrenceIdOf, openOccurrence } from '../../../domain/occurrence/entities/occurrence.ts';
import { type OccurrenceClock, occurrenceClock } from '../../../domain/occurrence/entities/occurrence-timing.ts';
import { toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import { currentDefinition, revisionOn } from '../../../domain/task/entities/task.ts';
import { planOccurrences } from '../../../domain/task/rules/occurrence-schedule.ts';
import type { Clock } from '../../ports/clock.ts';
import type { ChoiceRepository } from '../../task/ports/choice-repository.ts';
import type { TaskRepository } from '../../task/ports/task-repository.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';

/**
 * A Tarefa de hoje como a tela da tarefa guiada (Modo Foco) a mostra: uma etapa por vez e o relógio.
 * O relógio vem do servidor (`serverNow`); o app só interpola entre uma resposta e outra.
 */
export interface MyTask {
  /** A Ocorrência de hoje: a gravada, ou a prevista (Pendente) se nada aconteceu com ela ainda. */
  readonly occurrence: Occurrence;
  readonly title: string;
  readonly icon: string;
  /** As etapas da Tarefa no dia da Ocorrência, na ordem em que a criança faz. */
  readonly steps: readonly string[];
  /** `null` numa Tarefa sem tempo. */
  readonly clock: OccurrenceClock | null;
  /** Aviso "Atrasada": não muda estado nem valor. */
  readonly late: boolean;
  readonly serverNow: Date;
}

export interface GetMyTaskDeps {
  readonly occurrences: OccurrenceRepository;
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
  readonly clock: Clock;
}

function notFound(): never {
  throw new DomainError('occurrence.not-found', 'Ocorrência não encontrada.');
}

/**
 * A criança abre uma das suas Tarefas de hoje (dia de São Paulo, CA-002-13). Só lê: se a Ocorrência ainda
 * não foi gravada, ela é prevista em memória pela recorrência e pelas Escolhas e só é gravada quando a
 * criança começa. Tarefa de outra criança, de outra Família ou que não acontece hoje é tratada como inexistente.
 */
export async function getMyTaskUseCase(deps: GetMyTaskDeps, actor: Actor, taskId: string): Promise<MyTask> {
  assertChild(actor);
  const now = deps.clock.now();
  const today = toSaoPauloDate(now);
  const task = await deps.tasks.findById(taskId);
  if (!task || task.familyId !== actor.familyId || task.childId !== actor.id) notFound();

  let occurrence = await deps.occurrences.findById(occurrenceIdOf(taskId, today));
  if (occurrence && (occurrence.familyId !== actor.familyId || occurrence.childId !== actor.id)) notFound();
  if (!occurrence) {
    const choices = await deps.choices.listByChild(actor.id, today, today);
    const [planned] = planOccurrences([task], choices, today, today);
    if (!planned) notFound();
    occurrence = openOccurrence(planned, actor.familyId);
  }

  const definition = revisionOn(task, occurrence.date) ?? currentDefinition(task);
  return {
    occurrence,
    title: definition.title,
    icon: definition.icon,
    steps: definition.steps,
    clock: occurrenceClock(occurrence, now),
    late: isLate(occurrence, now),
    serverNow: now,
  };
}
