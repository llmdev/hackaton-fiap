import type { AchievementRepository } from '../../application/progress/ports/achievement-repository.ts';
import { type Achievement, achievementKey } from '../../domain/progress/entities/achievement.ts';

/** Conquistas em memória: uma por criança e chave. */
export class InMemoryAchievementRepository implements AchievementRepository {
  readonly achievements: Achievement[] = [];

  async add(achievement: Achievement): Promise<void> {
    const key = achievementKey(achievement.badge);
    const owned = this.achievements.some((existing) => existing.childId === achievement.childId && achievementKey(existing.badge) === key);
    if (!owned) this.achievements.push(achievement);
  }

  async listByChild(childId: string): Promise<Achievement[]> {
    return this.achievements.filter((achievement) => achievement.childId === childId);
  }
}
