import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { buildDayItems, type DayItem, featuredItem, periodAt } from '../../../domain/occurrence/rules/day-view.ts';
import { seedBalance } from '../../../domain/seeds/entities/seed-entry.ts';
import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import type { Skill } from '../../../domain/task/entities/skill.ts';
import { type Period, revisionOn } from '../../../domain/task/entities/task.ts';
import type { Clock } from '../../ports/clock.ts';
import { assertCanViewChild } from '../../progress/use-cases/child-access.ts';
import type { SeedLedger } from '../../seeds/ports/seed-ledger.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { ChoiceRepository } from '../../task/ports/choice-repository.ts';
import type { TaskRepository } from '../../task/ports/task-repository.ts';
import { getToday } from '../../task/use-cases/get-today.ts';
import { listOccurrencesUseCase } from '../../task/use-cases/list-occurrences.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';

/** Uma Tarefa oferecida numa Escolha, com o que a criança precisa ver para escolher. */
export interface ChoiceOption {
  readonly taskId: string;
  readonly title: string;
  readonly icon: string;
  readonly skill: Skill;
  readonly seeds: number;
}

/** Escolha de hoje que a criança ainda não fez ("Eu escolho", RF13). */
export interface PendingChoice {
  readonly choiceId: string;
  readonly period: Period;
  readonly options: readonly ChoiceOption[];
}

/** O "Meu dia" (RF11): os itens da linha do tempo, o destaque, as Escolhas pendentes e o saldo. */
export interface ChildDay {
  readonly date: CalendarDate;
  /** O período de agora em São Paulo, para a tela marcar "Agora" e cumprimentar. */
  readonly currentPeriod: Period;
  readonly items: readonly DayItem[];
  readonly featuredOccurrenceId: string | null;
  readonly pendingChoices: readonly PendingChoice[];
  readonly seedBalance: number;
}

export interface GetChildDayDeps {
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
  readonly occurrences: OccurrenceRepository;
  readonly seeds: SeedLedger;
  readonly children: ChildDirectory;
  readonly clock: Clock;
}

/**
 * O dia de hoje de uma criança, no dia de São Paulo (CA-002-13). Só lê: as Ocorrências previstas não são
 * gravadas aqui, e sim quando algo acontece com elas. A própria criança ou um Responsável da Família pode ver;
 * tudo o que vem dos repositórios é filtrado pela Família do Actor (CA-002-08).
 */
export async function getChildDayUseCase(deps: GetChildDayDeps, actor: Actor, childId: string): Promise<ChildDay> {
  await assertCanViewChild(deps.children, actor, childId);
  const { familyId } = actor;
  const now = deps.clock.now();
  const date = getToday(deps.clock);
  const planned = await listOccurrencesUseCase(deps, { familyId, childId, from: date, to: date });
  const stored = (await deps.occurrences.listByChild(childId, date, date)).filter((item) => item.familyId === familyId);
  const items = buildDayItems(planned, stored, now);

  const tasks = new Map(
    (await deps.tasks.listByChild(childId)).filter((task) => task.familyId === familyId).map((task) => [task.id, task]),
  );
  const pendingChoices: PendingChoice[] = [];
  for (const choice of await deps.choices.listByChild(childId, date, date)) {
    if (choice.chosenTaskId !== null) continue;
    const options = choice.taskIds.flatMap((taskId): ChoiceOption[] => {
      const task = tasks.get(taskId);
      const revision = task ? revisionOn(task, date) : null;
      if (!revision) return [];
      return [{ taskId, title: revision.title, icon: revision.icon, skill: revision.skill, seeds: revision.seeds }];
    });
    // Uma Escolha só faz sentido com pelo menos duas opções que ainda valem hoje.
    if (options.length >= 2) pendingChoices.push({ choiceId: choice.id, period: choice.period, options });
  }

  const entries = (await deps.seeds.listByChild(childId)).filter((entry) => entry.familyId === familyId);
  return {
    date,
    currentPeriod: periodAt(now),
    items,
    featuredOccurrenceId: featuredItem(items, now)?.occurrenceId ?? null,
    pendingChoices,
    seedBalance: seedBalance(entries),
  };
}

/** "Meu dia" pela sessão da criança: sempre o próprio dia. O Responsável usa `getChildDayUseCase`. */
export async function getMyDayUseCase(deps: GetChildDayDeps, actor: Actor): Promise<ChildDay> {
  assertChild(actor);
  return getChildDayUseCase(deps, actor, actor.id);
}
