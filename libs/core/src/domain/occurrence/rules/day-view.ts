import { toSaoPauloTime } from '../../shared/calendar-date.ts';
import type { Skill } from '../../task/entities/skill.ts';
import { type Period, PERIODS, type Schedule, type TaskTiming } from '../../task/entities/task.ts';
import type { PlannedOccurrence } from '../../task/rules/occurrence-schedule.ts';
import { isLate, type Occurrence, occurrenceIdOf, type OccurrenceStatus, openOccurrence } from '../entities/occurrence.ts';

/**
 * Um item do "Meu dia" (RF11): a Ocorrência de hoje como a criança a vê. Junta o que foi previsto pela
 * recorrência (título, ícone, etapas da revisão do dia) com o estado gravado, quando já existe.
 */
export interface DayItem {
  readonly occurrenceId: string;
  readonly taskId: string;
  readonly period: Period;
  readonly position: number;
  readonly title: string;
  readonly icon: string;
  readonly skill: Skill;
  readonly seeds: number;
  readonly steps: readonly string[];
  readonly schedule: Schedule | null;
  readonly timing: TaskTiming;
  readonly status: OccurrenceStatus;
  /** Aviso visual "Atrasada" (ver `isLate`): não muda estado nem valor. */
  readonly late: boolean;
  /** A criança pode subir ou descer esta Tarefa no período (sem horário e com a permissão). */
  readonly canReorder: boolean;
  readonly reviewComment: string | null;
}

/**
 * Onde começam a tarde e a noite, em "HH:MM" de São Paulo. A spec diz só que o período é obrigatório; estes
 * limites servem apenas para escolher a atividade em destaque e marcar "Agora" na linha do tempo.
 */
export const AFTERNOON_STARTS = '12:00';
export const EVENING_STARTS = '18:00';

/** O período do dia em São Paulo num instante, qualquer que seja o fuso do aparelho ou do servidor. */
export function periodAt(now: Date): Period {
  const time = toSaoPauloTime(now);
  if (time >= EVENING_STARTS) return 'evening';
  if (time >= AFTERNOON_STARTS) return 'afternoon';
  return 'morning';
}

/**
 * Monta os itens do dia na ordem de `planOccurrences` (período e posição). Sem linha gravada, a Ocorrência
 * ainda é só prevista e aparece Pendente, com a definição do dia. Com linha gravada, valem o estado e a
 * cópia guardada nela (sementes, Habilidade, horário e tempo do dia).
 */
export function buildDayItems(planned: readonly PlannedOccurrence[], stored: readonly Occurrence[], now: Date): DayItem[] {
  const byId = new Map(stored.map((occurrence) => [occurrence.id, occurrence]));
  return planned.map((plan) => {
    const { definition } = plan;
    // A Família não entra na visão do dia: a Ocorrência prevista só serve para calcular estado e atraso.
    const occurrence = byId.get(occurrenceIdOf(plan.taskId, plan.date)) ?? openOccurrence(plan, '');
    return {
      occurrenceId: occurrence.id,
      taskId: plan.taskId,
      period: definition.period,
      position: plan.position,
      title: definition.title,
      icon: definition.icon,
      skill: occurrence.skill,
      seeds: occurrence.seeds,
      steps: definition.steps,
      schedule: occurrence.schedule,
      timing: occurrence.timing,
      status: occurrence.status,
      late: isLate(occurrence, now),
      canReorder: definition.schedule === null && definition.childCanReorder,
      reviewComment: occurrence.reviewComment,
    };
  });
}

const RUNNING: readonly OccurrenceStatus[] = ['in-progress', 'paused'];

function scheduleContains(schedule: Schedule | null, time: string): boolean {
  return schedule !== null && schedule.start <= time && time <= schedule.end;
}

/**
 * A atividade em destaque (uma por vez, RF11), nesta ordem:
 * 1. a que está em andamento ou pausada;
 * 2. uma Pendente cujo horário contém agora;
 * 3. a primeira Pendente do período atual ou de um período seguinte.
 * Sem nenhuma, não há destaque (o dia acabou ou está tudo feito).
 */
export function featuredItem(items: readonly DayItem[], now: Date): DayItem | null {
  const running = items.find((item) => RUNNING.includes(item.status));
  if (running) return running;
  const time = toSaoPauloTime(now);
  const scheduledNow = items.find((item) => item.status === 'pending' && scheduleContains(item.schedule, time));
  if (scheduledNow) return scheduledNow;
  const current = PERIODS.indexOf(periodAt(now));
  return items.find((item) => item.status === 'pending' && PERIODS.indexOf(item.period) >= current) ?? null;
}
