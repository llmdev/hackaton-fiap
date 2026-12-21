import type { Achievement } from '../../../domain/progress/entities/achievement.ts';

/** Conquistas de cada criança. Nunca se apagam. */
export interface AchievementRepository {
  /** Grava a Conquista só se a criança ainda não tem uma com a mesma chave (`achievementKey`). */
  add(achievement: Achievement): Promise<void>;
  listByChild(childId: string): Promise<Achievement[]>;
}
