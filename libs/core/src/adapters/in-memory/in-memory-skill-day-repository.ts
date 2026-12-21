import type { SkillDayRepository } from '../../application/progress/ports/skill-day-repository.ts';
import type { SkillDay } from '../../domain/progress/rules/skill-mastery.ts';
import { addDays, type CalendarDate, calendarDate } from '../../domain/shared/calendar-date.ts';
import type { Skill } from '../../domain/task/entities/skill.ts';

const key = (childId: string, skill: Skill, date: CalendarDate) => `${childId}|${skill}|${date}`;

/** Dias de domínio em memória. `givePoints` monta um histórico para o teste. */
export class InMemorySkillDayRepository implements SkillDayRepository {
  private readonly days = new Map<string, SkillDay>();

  async find(childId: string, skill: Skill, date: CalendarDate): Promise<SkillDay | null> {
    return this.days.get(key(childId, skill, date)) ?? null;
  }

  async save(day: SkillDay): Promise<void> {
    this.days.set(key(day.childId, day.skill, day.date), day);
  }

  async listByChild(childId: string): Promise<SkillDay[]> {
    return [...this.days.values()].filter((day) => day.childId === childId);
  }

  /**
   * Dá `points` pontos de domínio na Habilidade, em dias seguidos que terminam antes de `before`
   * (2 pontos por dia e 1 no último, se o total for ímpar).
   */
  givePoints(childId: string, skill: Skill, points: number, before = calendarDate('2026-12-01'), familyId = 'f1'): void {
    let remaining = points;
    let date = before;
    while (remaining > 0) {
      date = addDays(date, -1);
      const dayPoints = remaining >= 2 ? 2 : 1;
      this.days.set(key(childId, skill, date), { familyId, childId, skill, date, points: dayPoints });
      remaining -= dayPoints;
    }
  }
}
