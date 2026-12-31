import { type Achievement, type AchievementBadge, upcomingBadges } from '../../../domain/progress/entities/achievement.ts';
import {
  levelForPoints,
  masteryPointsOf,
  nextLevelThreshold,
  SKILL_LEVEL_THRESHOLDS,
  type SkillDay,
} from '../../../domain/progress/rules/skill-mastery.ts';
import { SKILLS, type Skill } from '../../../domain/task/entities/skill.ts';
import type { SkillLevel } from '../../../domain/task/entities/task.ts';
import type { AchievementRepository } from '../ports/achievement-repository.ts';
import type { SkillDayRepository } from '../ports/skill-day-repository.ts';

export interface SkillProgress {
  readonly skill: Skill;
  readonly points: number;
  readonly level: SkillLevel;
  /** Pontos em que o nível atual começa: com `nextLevelAt`, dá a barra de progresso até o próximo. */
  readonly levelStartsAt: number;
  /** Pontos que levam ao próximo nível; `null` em Floresta. */
  readonly nextLevelAt: number | null;
}

/** Habilidades e Conquistas de uma criança, sem sementes: o que "Meu progresso" e o painel têm em comum. */
export interface SkillsAndAchievements {
  readonly childId: string;
  /** As 6 Habilidades, na ordem da lista fixa. */
  readonly skills: readonly SkillProgress[];
  /** Dias, no total, com ao menos uma tarefa concluída. */
  readonly completedDays: number;
  /** As Conquistas obtidas, na ordem em que foram ganhas. */
  readonly achievements: readonly Achievement[];
  /** As que ainda faltam (ver `upcomingBadges`). */
  readonly upcomingAchievements: readonly AchievementBadge[];
}

export interface SkillsAndAchievementsDeps {
  readonly skillDays: SkillDayRepository;
  readonly achievements: AchievementRepository;
}

/** Nível e pontos por Habilidade, com as regras de `skill-mastery` (nada recalculado aqui). */
export function skillProgressOf(days: readonly SkillDay[]): SkillProgress[] {
  return SKILLS.map((skill): SkillProgress => {
    const points = masteryPointsOf(days, skill);
    const level = levelForPoints(points);
    return { skill, points, level, levelStartsAt: SKILL_LEVEL_THRESHOLDS[level], nextLevelAt: nextLevelThreshold(level) };
  });
}

/**
 * Lê Habilidades e Conquistas de uma criança já autorizada pelo caso de uso. Só entra o que é da Família do
 * Actor, mesmo que o adaptador devolva mais (isolamento, ADR-0016).
 */
export async function loadSkillsAndAchievements(
  deps: SkillsAndAchievementsDeps,
  familyId: string,
  childId: string,
): Promise<SkillsAndAchievements> {
  const days = (await deps.skillDays.listByChild(childId)).filter((day) => day.familyId === familyId);
  const achievements = (await deps.achievements.listByChild(childId)).filter((item) => item.familyId === familyId);
  const skills = skillProgressOf(days);
  const levels = Object.fromEntries(skills.map((item) => [item.skill, item.level])) as Record<Skill, SkillLevel>;
  return {
    childId,
    skills,
    completedDays: new Set(days.map((day) => day.date)).size,
    achievements,
    upcomingAchievements: upcomingBadges(achievements, levels),
  };
}
