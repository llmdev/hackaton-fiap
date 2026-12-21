import type { Actor } from '../../../domain/access/entities/actor.ts';
import type { Achievement } from '../../../domain/progress/entities/achievement.ts';
import { levelForPoints, masteryPointsOf, nextLevelThreshold } from '../../../domain/progress/rules/skill-mastery.ts';
import { seedBalance } from '../../../domain/seeds/entities/seed-entry.ts';
import { SKILLS, type Skill } from '../../../domain/task/entities/skill.ts';
import type { SkillLevel } from '../../../domain/task/entities/task.ts';
import type { SeedLedger } from '../../seeds/ports/seed-ledger.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { AchievementRepository } from '../ports/achievement-repository.ts';
import type { SkillDayRepository } from '../ports/skill-day-repository.ts';
import { assertCanViewChild } from './child-access.ts';

export interface SkillProgress {
  readonly skill: Skill;
  readonly points: number;
  readonly level: SkillLevel;
  /** Pontos que levam ao próximo nível; `null` em Floresta. */
  readonly nextLevelAt: number | null;
}

export interface ChildProgress {
  readonly childId: string;
  readonly seedBalance: number;
  readonly skills: readonly SkillProgress[];
  /** Dias, no total, com ao menos uma tarefa concluída. */
  readonly completedDays: number;
  readonly achievements: readonly Achievement[];
}

export interface GetChildProgressDeps {
  readonly seeds: SeedLedger;
  readonly skillDays: SkillDayRepository;
  readonly achievements: AchievementRepository;
  readonly children: ChildDirectory;
}

/** O progresso de uma criança ("Meu progresso" e o painel do responsável): saldo, Habilidades e Conquistas. */
export async function getChildProgressUseCase(
  deps: GetChildProgressDeps,
  command: { readonly actor: Actor; readonly childId: string },
): Promise<ChildProgress> {
  const { actor, childId } = command;
  await assertCanViewChild(deps.children, actor, childId);
  const days = (await deps.skillDays.listByChild(childId)).filter((day) => day.familyId === actor.familyId);
  const entries = (await deps.seeds.listByChild(childId)).filter((entry) => entry.familyId === actor.familyId);
  const achievements = (await deps.achievements.listByChild(childId)).filter((item) => item.familyId === actor.familyId);
  const skills = SKILLS.map((skill): SkillProgress => {
    const points = masteryPointsOf(days, skill);
    const level = levelForPoints(points);
    return { skill, points, level, nextLevelAt: nextLevelThreshold(level) };
  });
  return {
    childId,
    seedBalance: seedBalance(entries),
    skills,
    completedDays: new Set(days.map((day) => day.date)).size,
    achievements,
  };
}
