import type { CalendarDate } from '../../shared/calendar-date.ts';
import { SKILLS, type Skill } from '../../task/entities/skill.ts';
import type { SkillLevel } from '../../task/entities/task.ts';

/**
 * Pontos de domínio que levam a cada Nível de habilidade (spec 001):
 * Broto (1) desde o início, Muda (2) com 7, Arbusto (3) com 21, Árvore (4) com 45 e Floresta (5) com 80.
 */
export const SKILL_LEVEL_THRESHOLDS: Readonly<Record<SkillLevel, number>> = { 1: 0, 2: 7, 3: 21, 4: 45, 5: 80 };

const LEVELS_DESCENDING: readonly SkillLevel[] = [5, 4, 3, 2, 1];

/** Pontos de um dia numa Habilidade: 2 com autonomia, 1 de outra forma (0 é não ter o dia). */
export type DailyMasteryPoints = 1 | 2;

/**
 * O nível que um total de pontos alcança. Como os pontos só se somam, o nível nunca cai.
 */
export function levelForPoints(points: number): SkillLevel {
  return LEVELS_DESCENDING.find((level) => points >= SKILL_LEVEL_THRESHOLDS[level]) ?? 1;
}

/** Quantos pontos levam ao próximo nível; `null` em Floresta, o último. */
export function nextLevelThreshold(level: SkillLevel): number | null {
  return level === 5 ? null : SKILL_LEVEL_THRESHOLDS[(level + 1) as SkillLevel];
}

/** Uma Ocorrência concluída, do ponto de vista do domínio de habilidade. */
export interface SkillCompletion {
  readonly skill: Skill;
  /** Concluída sem precisar de confirmação. */
  readonly withoutConfirmation: boolean;
  /** A criança pediu ajuda durante a Ocorrência. Não muda sementes nem estado, só o bônus de autonomia. */
  readonly askedForHelp: boolean;
}

/** 2 pontos se a conclusão foi sem confirmação e sem pedir ajuda; 1 ponto de outra forma. */
export function completionPoints(completion: SkillCompletion): DailyMasteryPoints {
  return completion.withoutConfirmation && !completion.askedForHelp ? 2 : 1;
}

/**
 * Pontos de domínio de um dia, por Habilidade: no máximo uma vez por dia por Habilidade, valendo a melhor
 * conclusão do dia. Constância e autonomia contam, volume não: 5 tarefas de Casa no dia rendem 2, não 10.
 */
export function dailyMasteryPoints(completions: readonly SkillCompletion[]): Map<Skill, DailyMasteryPoints> {
  const points = new Map<Skill, DailyMasteryPoints>();
  for (const completion of completions) {
    const earned = completionPoints(completion);
    if (earned > (points.get(completion.skill) ?? 0)) points.set(completion.skill, earned);
  }
  return points;
}

/** Os pontos de domínio de uma criança numa Habilidade num dia (o dia é o da Ocorrência). */
export interface SkillDay {
  readonly familyId: string;
  readonly childId: string;
  readonly skill: Skill;
  readonly date: CalendarDate;
  readonly points: DailyMasteryPoints;
}

/**
 * Soma uma conclusão ao dia da Habilidade: o dia fica com a melhor pontuação entre o que já tinha e a nova
 * conclusão. Devolve o mesmo dia quando nada muda.
 */
export function recordSkillCompletion(
  day: SkillDay | null,
  completion: SkillCompletion & { readonly familyId: string; readonly childId: string; readonly date: CalendarDate },
): SkillDay {
  const points = completionPoints(completion);
  if (day && day.points >= points) return day;
  const { familyId, childId, skill, date } = completion;
  return { familyId, childId, skill, date, points };
}

/** Total de pontos de domínio de uma Habilidade. */
export function masteryPointsOf(days: readonly SkillDay[], skill: Skill): number {
  return days.filter((day) => day.skill === skill).reduce((sum, day) => sum + day.points, 0);
}

/** Nível atual em cada Habilidade, a partir dos dias de domínio. */
export function skillLevelsOf(days: readonly SkillDay[]): Record<Skill, SkillLevel> {
  return Object.fromEntries(SKILLS.map((skill) => [skill, levelForPoints(masteryPointsOf(days, skill))])) as Record<Skill, SkillLevel>;
}
