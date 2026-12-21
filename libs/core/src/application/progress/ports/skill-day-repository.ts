import type { SkillDay } from '../../../domain/progress/rules/skill-mastery.ts';
import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';
import type { Skill } from '../../../domain/task/entities/skill.ts';

/** Pontos de domínio por criança, Habilidade e dia. Um registro por (criança, Habilidade, dia). */
export interface SkillDayRepository {
  find(childId: string, skill: Skill, date: CalendarDate): Promise<SkillDay | null>;
  save(day: SkillDay): Promise<void>;
  listByChild(childId: string): Promise<SkillDay[]>;
}
