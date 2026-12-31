import type { Actor } from '../../../domain/access/entities/actor.ts';
import type { ChildAvatarTone } from '../../../domain/family/entities/child.ts';
import { buildDayItems, type DayItem, periodAt } from '../../../domain/occurrence/rules/day-view.ts';
import {
  awaitingSince,
  groupByPeriod,
  type PeriodGroup,
  type Progress,
  progressOf,
  sumProgress,
} from '../../../domain/occurrence/rules/week-view.ts';
import {
  addDays,
  type CalendarDate,
  datesBetween,
  toSaoPauloTime,
  WEEK_LENGTH,
  weekStartOf,
} from '../../../domain/shared/calendar-date.ts';
import type { Skill } from '../../../domain/task/entities/skill.ts';
import { type Period, revisionOn } from '../../../domain/task/entities/task.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { FocusBlockRepository } from '../../focus/ports/focus-block-repository.ts';
import { countDoneBlocksToday } from '../../focus/use-cases/focus-blocks.ts';
import type { Clock } from '../../ports/clock.ts';
import { assertGuardianOfChild } from '../../progress/use-cases/child-access.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { ChoiceRepository } from '../../task/ports/choice-repository.ts';
import type { TaskRepository } from '../../task/ports/task-repository.ts';
import { getToday } from '../../task/use-cases/get-today.ts';
import { listOccurrencesUseCase, MAX_OCCURRENCE_RANGE_DAYS } from '../../task/use-cases/list-occurrences.ts';
import type { OccurrenceRepository } from '../ports/occurrence-repository.ts';
import type { AgendaEntry, WeeklyAgenda } from '../ports/weekly-agenda.ts';

/**
 * Até quantos dias para trás o "Esperando você" procura Ocorrências aguardando confirmação. O encerramento
 * do dia não mexe nelas, então uma de dias atrás continua esperando o Responsável.
 */
export const WAITING_LOOKBACK_DAYS = MAX_OCCURRENCE_RANGE_DAYS;

/** Um dia da semana no painel: as Ocorrências por período, o progresso e, se houver a porta, os Compromissos. */
export interface DashboardDay {
  readonly date: CalendarDate;
  readonly isToday: boolean;
  /** Só Ocorrências: Compromissos não contam (spec 003). */
  readonly progress: Progress;
  /** Sempre manhã, tarde e noite, nessa ordem; cada item é montado como no "Meu dia". */
  readonly periods: readonly PeriodGroup<DayItem>[];
  /** Compromissos do dia (agenda escolar, #24); ausente enquanto a porta `WeeklyAgenda` não é ligada. */
  readonly agenda?: readonly AgendaEntry[];
}

/** Uma Ocorrência que aguarda o Responsável confirmar ("Esperando você"). */
export interface WaitingOccurrence {
  readonly occurrenceId: string;
  readonly taskId: string;
  readonly date: CalendarDate;
  readonly period: Period;
  readonly title: string;
  readonly icon: string;
  readonly skill: Skill;
  readonly seeds: number;
  /** Quando a criança mandou para confirmação. */
  readonly since: Date | null;
}

/** Resumo de uma criança na visão da família (alternar entre crianças). */
export interface FamilyChildSummary {
  readonly childId: string;
  readonly nickname: string;
  readonly avatarTone: ChildAvatarTone;
  readonly hasPhoto: boolean;
  /** Progresso de hoje. */
  readonly today: Progress;
  /** Quantas Ocorrências dela esperam confirmação. */
  readonly waiting: number;
  /** Blocos de foco feitos hoje. */
  readonly focusBlocksToday: number;
}

/** O painel semanal de uma criança (RF04) com a visão da família (RF04.1). */
export interface WeeklyDashboard {
  readonly childId: string;
  readonly today: CalendarDate;
  /** Hora de agora em São Paulo ("HH:MM"), para a linha do agora na agenda. */
  readonly currentTime: string;
  readonly currentPeriod: Period;
  /** Segunda-feira da semana mostrada. */
  readonly weekStart: CalendarDate;
  /** Domingo da semana mostrada. */
  readonly weekEnd: CalendarDate;
  /** Os 7 dias, de segunda a domingo. */
  readonly days: readonly DashboardDay[];
  /** Soma dos dias da semana ("x de y tarefas feitas"). */
  readonly week: Progress;
  /** "Esperando você": da mais antiga para a mais recente, qualquer que seja a semana mostrada. */
  readonly waiting: readonly WaitingOccurrence[];
  /** Foco do dia: blocos de foco feitos hoje pela criança. */
  readonly focus: { readonly blocksDoneToday: number };
  /** Todas as crianças da Família, na ordem do cadastro. */
  readonly family: readonly FamilyChildSummary[];
}

export interface GetWeeklyDashboardDeps {
  readonly tasks: TaskRepository;
  readonly choices: ChoiceRepository;
  readonly occurrences: OccurrenceRepository;
  readonly focusBlocks: FocusBlockRepository;
  readonly children: ChildRepository & ChildDirectory;
  readonly clock: Clock;
  /** Opcional: Compromissos da agenda escolar (#24). */
  readonly agenda?: WeeklyAgenda;
}

export interface WeeklyDashboardQuery {
  readonly childId: string;
  /** Qualquer dia da semana desejada; sem ele, a semana de hoje em São Paulo. */
  readonly week?: CalendarDate;
}

type ReadDeps = Pick<GetWeeklyDashboardDeps, 'tasks' | 'choices' | 'occurrences'>;

/** Os itens de cada dia do intervalo, como no "Meu dia": previstos pela recorrência, com o estado gravado. */
async function itemsByDate(
  deps: ReadDeps,
  familyId: string,
  childId: string,
  from: CalendarDate,
  to: CalendarDate,
  now: Date,
): Promise<Map<CalendarDate, DayItem[]>> {
  const planned = await listOccurrencesUseCase(deps, { familyId, childId, from, to });
  const stored = (await deps.occurrences.listByChild(childId, from, to)).filter((item) => item.familyId === familyId);
  const byDate = new Map<CalendarDate, DayItem[]>();
  for (const date of datesBetween(from, to)) {
    byDate.set(
      date,
      buildDayItems(
        planned.filter((plan) => plan.date === date),
        stored.filter((occurrence) => occurrence.date === date),
        now,
      ),
    );
  }
  return byDate;
}

/** Ocorrências da criança que aguardam confirmação, com título e ícone do dia delas. */
async function waitingOf(deps: ReadDeps, familyId: string, childId: string, today: CalendarDate): Promise<WaitingOccurrence[]> {
  const from = addDays(today, -(WAITING_LOOKBACK_DAYS - 1));
  const awaiting = (await deps.occurrences.listByChild(childId, from, today)).filter(
    (occurrence) => occurrence.familyId === familyId && occurrence.status === 'awaiting-confirmation',
  );
  if (awaiting.length === 0) return [];
  const tasks = new Map(
    (await deps.tasks.listByChild(childId)).filter((task) => task.familyId === familyId).map((task) => [task.id, task]),
  );
  const waiting = awaiting.flatMap((occurrence): WaitingOccurrence[] => {
    const task = tasks.get(occurrence.taskId);
    const revision = task ? revisionOn(task, occurrence.date) : null;
    if (!revision) return [];
    return [
      {
        occurrenceId: occurrence.id,
        taskId: occurrence.taskId,
        date: occurrence.date,
        period: revision.period,
        title: revision.title,
        icon: revision.icon,
        skill: occurrence.skill,
        seeds: occurrence.seeds,
        since: awaitingSince(occurrence),
      },
    ];
  });
  return waiting.sort(
    (a, b) => a.date.localeCompare(b.date) || (a.since?.getTime() ?? 0) - (b.since?.getTime() ?? 0),
  );
}

/**
 * Painel semanal de uma criança para o Responsável da Família (RF04, RF04.1). A semana vai de segunda a
 * domingo e "hoje" é o dia de São Paulo (CA-002-13). Só lê: Ocorrências previstas não são gravadas.
 * Tudo o que vem dos repositórios é filtrado pela Família do Actor (CA-002-08); a criança não abre o painel.
 */
export async function getWeeklyDashboardUseCase(
  deps: GetWeeklyDashboardDeps,
  actor: Actor,
  query: WeeklyDashboardQuery,
): Promise<WeeklyDashboard> {
  const { childId } = query;
  await assertGuardianOfChild(deps.children, actor, childId);
  const { familyId } = actor;
  const now = deps.clock.now();
  const today = getToday(deps.clock);
  const weekStart = weekStartOf(query.week ?? today);
  const weekEnd = addDays(weekStart, WEEK_LENGTH - 1);

  const items = await itemsByDate(deps, familyId, childId, weekStart, weekEnd, now);
  const agenda = deps.agenda ? await deps.agenda.listForChild(familyId, childId, weekStart, weekEnd) : null;
  const days = datesBetween(weekStart, weekEnd).map((date): DashboardDay => {
    const dayItems = items.get(date) ?? [];
    const day: DashboardDay = {
      date,
      isToday: date === today,
      progress: progressOf(dayItems),
      periods: groupByPeriod(dayItems),
    };
    return agenda ? { ...day, agenda: agenda.filter((entry) => entry.date === date) } : day;
  });

  const family: FamilyChildSummary[] = [];
  let waiting: WaitingOccurrence[] = [];
  let blocksDoneToday = 0;
  for (const child of await deps.children.listByFamily(familyId)) {
    if (child.familyId !== familyId) continue;
    const childWaiting = await waitingOf(deps, familyId, child.id, today);
    const focusBlocksToday = await countDoneBlocksToday(deps, child.id, now);
    const todayItems = (await itemsByDate(deps, familyId, child.id, today, today, now)).get(today) ?? [];
    if (child.id === childId) {
      waiting = childWaiting;
      blocksDoneToday = focusBlocksToday;
    }
    family.push({
      childId: child.id,
      nickname: child.nickname,
      avatarTone: child.avatarTone,
      hasPhoto: child.photoKey !== null,
      today: progressOf(todayItems),
      waiting: childWaiting.length,
      focusBlocksToday,
    });
  }

  return {
    childId,
    today,
    currentTime: toSaoPauloTime(now),
    currentPeriod: periodAt(now),
    weekStart,
    weekEnd,
    days,
    week: sumProgress(days.map((day) => day.progress)),
    waiting,
    focus: { blocksDoneToday },
    family,
  };
}
