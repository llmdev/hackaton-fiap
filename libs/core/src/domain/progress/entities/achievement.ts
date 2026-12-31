import type { CalendarDate } from '../../shared/calendar-date.ts';
import { SKILLS, type Skill } from '../../task/entities/skill.ts';
import type { SkillLevel } from '../../task/entities/task.ts';

/** Marcos de dias com ao menos uma tarefa concluída, no total e não em sequência. */
export const COMPLETED_DAYS_MILESTONES = [10, 30, 100] as const;
export type CompletedDaysMilestone = (typeof COMPLETED_DAYS_MILESTONES)[number];

/** Níveis a que se sobe (Broto é o ponto de partida, não uma subida). */
export type ReachedSkillLevel = Exclude<SkillLevel, 1>;

/** A lista fixa de Conquistas (spec 001). */
export type AchievementBadge =
  | { readonly kind: 'first-task' }
  | { readonly kind: 'first-task-without-help' }
  | { readonly kind: 'first-exchange' }
  | { readonly kind: 'completed-days'; readonly days: CompletedDaysMilestone }
  | { readonly kind: 'level-up'; readonly skill: Skill; readonly level: ReachedSkillLevel };

/** Conquista de uma criança: marco automático e permanente. Não rende sementes e nunca se perde. */
export interface Achievement {
  readonly familyId: string;
  readonly childId: string;
  readonly badge: AchievementBadge;
  readonly earnedAt: Date;
}

/** Chave estável de uma Conquista: uma criança ganha cada uma no máximo uma vez. */
export function achievementKey(badge: AchievementBadge): string {
  switch (badge.kind) {
    case 'completed-days':
      return `completed-days:${badge.days}`;
    case 'level-up':
      return `level-up:${badge.skill}:${badge.level}`;
    default:
      return badge.kind;
  }
}

/** O que se sabe do progresso da criança para avaliar as Conquistas. */
export interface ProgressFacts {
  /** Dias em que concluiu ao menos uma tarefa (repetidos contam uma vez). */
  readonly completedDates: readonly CalendarDate[];
  /** Já concluiu alguma tarefa sem pedir ajuda. */
  readonly completedWithoutHelp: boolean;
  /** Nível atual por Habilidade; quem não aparece está em Broto. */
  readonly levels: Partial<Readonly<Record<Skill, SkillLevel>>>;
  /** Já fez uma troca na loja (issue #8). */
  readonly exchanged: boolean;
}

/** Todas as Conquistas que os fatos justificam. Dias contam no total, sem exigir sequência. */
export function earnedBadges(facts: ProgressFacts): AchievementBadge[] {
  const badges: AchievementBadge[] = [];
  const days = new Set(facts.completedDates).size;
  if (days > 0) badges.push({ kind: 'first-task' });
  if (facts.completedWithoutHelp) badges.push({ kind: 'first-task-without-help' });
  if (facts.exchanged) badges.push({ kind: 'first-exchange' });
  for (const milestone of COMPLETED_DAYS_MILESTONES) {
    if (days >= milestone) badges.push({ kind: 'completed-days', days: milestone });
  }
  for (const skill of SKILLS) {
    const current = facts.levels[skill] ?? 1;
    for (let level = 2; level <= current; level += 1) {
      badges.push({ kind: 'level-up', skill, level: level as ReachedSkillLevel });
    }
  }
  return badges;
}

/** As Conquistas que os fatos justificam e a criança ainda não tem. As que ela tem nunca saem. */
export function newBadges(facts: ProgressFacts, owned: readonly Achievement[]): AchievementBadge[] {
  const ownedKeys = new Set(owned.map((achievement) => achievementKey(achievement.badge)));
  return earnedBadges(facts).filter((badge) => !ownedKeys.has(achievementKey(badge)));
}

/**
 * As Conquistas que a criança ainda pode ganhar ("as que faltam" em Meu progresso), na ordem da lista fixa:
 * as de marco único e de dias que ela ainda não tem e, por Habilidade, só a subida para o próximo nível
 * (Floresta não tem próximo). Mostrar as 24 subidas de uma vez afogaria o que está perto.
 */
export function upcomingBadges(
  owned: readonly Achievement[],
  levels: Partial<Readonly<Record<Skill, SkillLevel>>>,
): AchievementBadge[] {
  const ownedKeys = new Set(owned.map((achievement) => achievementKey(achievement.badge)));
  const candidates: AchievementBadge[] = [
    { kind: 'first-task' },
    { kind: 'first-task-without-help' },
    { kind: 'first-exchange' },
    ...COMPLETED_DAYS_MILESTONES.map((days): AchievementBadge => ({ kind: 'completed-days', days })),
  ];
  for (const skill of SKILLS) {
    const current = levels[skill] ?? 1;
    if (current < 5) candidates.push({ kind: 'level-up', skill, level: (current + 1) as ReachedSkillLevel });
  }
  return candidates.filter((badge) => !ownedKeys.has(achievementKey(badge)));
}
