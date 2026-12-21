import type { Skill } from '../../../domain/task/entities/skill.ts';
import type { SkillLevel } from '../../../domain/task/entities/task.ts';

/** Nível de habilidade atual da criança, usado pela forma de confirmação "por nível" (o cálculo é da issue #7). */
export interface SkillLevels {
  levelOf(childId: string, skill: Skill): Promise<SkillLevel>;
}
