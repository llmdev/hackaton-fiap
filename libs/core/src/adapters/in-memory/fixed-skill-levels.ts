import type { SkillLevels } from '../../application/occurrence/ports/skill-levels.ts';
import type { Skill } from '../../domain/task/entities/skill.ts';
import type { SkillLevel } from '../../domain/task/entities/task.ts';

/** Níveis definidos pelo teste; quem não tem nível definido está em Broto (1). */
export class FixedSkillLevels implements SkillLevels {
  private readonly levels = new Map<string, SkillLevel>();

  set(childId: string, skill: Skill, level: SkillLevel): void {
    this.levels.set(`${childId}|${skill}`, level);
  }

  async levelOf(childId: string, skill: Skill): Promise<SkillLevel> {
    return this.levels.get(`${childId}|${skill}`) ?? 1;
  }
}
