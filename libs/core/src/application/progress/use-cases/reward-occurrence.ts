import type { Occurrence, OccurrenceSeedCredit } from '../../../domain/occurrence/entities/occurrence.ts';
import { type Achievement, newBadges } from '../../../domain/progress/entities/achievement.ts';
import { levelForPoints, masteryPointsOf, recordSkillCompletion, skillLevelsOf } from '../../../domain/progress/rules/skill-mastery.ts';
import { occurrenceSeedEntry } from '../../../domain/seeds/entities/seed-entry.ts';
import type { Skill } from '../../../domain/task/entities/skill.ts';
import type { SkillLevel } from '../../../domain/task/entities/task.ts';
import type { SeedLedger } from '../../seeds/ports/seed-ledger.ts';
import type { AchievementRepository } from '../ports/achievement-repository.ts';
import type { HelpRequests } from '../ports/help-requests.ts';
import type { SkillDayRepository } from '../ports/skill-day-repository.ts';

/** O que uma Ocorrência concluída ou confirmada rende: sementes, pontos de domínio e Conquistas. */
export interface RewardOccurrenceDeps {
  readonly seeds: SeedLedger;
  readonly skillDays: SkillDayRepository;
  readonly achievements: AchievementRepository;
  readonly helpRequests: HelpRequests;
}

/** Nível atual da criança numa Habilidade, pelos pontos de domínio somados. Nunca cai. */
export async function skillLevelOf(skillDays: SkillDayRepository, childId: string, skill: Skill): Promise<SkillLevel> {
  return levelForPoints(masteryPointsOf(await skillDays.listByChild(childId), skill));
}

export interface GrantAchievementsParams {
  readonly familyId: string;
  readonly childId: string;
  readonly at: Date;
  /** A ação que avalia agora é uma tarefa concluída sem pedir ajuda. */
  readonly completedWithoutHelp?: boolean;
  /** A ação que avalia agora é uma troca na loja (issue #8). */
  readonly exchanged?: boolean;
}

/**
 * Avalia as Conquistas da criança e grava as que ela ganhou agora. As que já tem nunca saem.
 * Devolve só as novas, para a tela comemorar.
 */
export async function grantAchievements(
  deps: Pick<RewardOccurrenceDeps, 'skillDays' | 'achievements'>,
  params: GrantAchievementsParams,
): Promise<Achievement[]> {
  const { familyId, childId, at } = params;
  const days = await deps.skillDays.listByChild(childId);
  const owned = await deps.achievements.listByChild(childId);
  const owns = (kind: Achievement['badge']['kind']) => owned.some((achievement) => achievement.badge.kind === kind);
  const badges = newBadges(
    {
      completedDates: days.map((day) => day.date),
      completedWithoutHelp: params.completedWithoutHelp === true || owns('first-task-without-help'),
      levels: skillLevelsOf(days),
      exchanged: params.exchanged === true || owns('first-exchange'),
    },
    owned,
  );
  const earned = badges.map((badge): Achievement => ({ familyId, childId, badge, earnedAt: at }));
  for (const achievement of earned) await deps.achievements.add(achievement);
  return earned;
}

/**
 * Recompensa uma Ocorrência que acabou de chegar a Concluída ou Confirmada. Chamado uma única vez por
 * Ocorrência, dentro da chave de idempotência de quem concluiu ou confirmou:
 * - credita as sementes no Livro de Sementes (pedir ajuda não tira nada);
 * - soma o dia ao domínio da Habilidade (2 pontos sem confirmação e sem ajuda, 1 de outra forma,
 *   no máximo uma vez por dia por Habilidade; o dia é o da Ocorrência);
 * - avalia as Conquistas (primeira tarefa, primeira sem ajuda, dias concluídos, subida de nível).
 */
export async function rewardOccurrence(
  deps: RewardOccurrenceDeps,
  occurrence: Occurrence,
  credit: OccurrenceSeedCredit,
): Promise<Achievement[]> {
  const { familyId, childId, skill, date } = occurrence;
  await deps.seeds.add(occurrenceSeedEntry(credit));
  const askedForHelp = await deps.helpRequests.askedForHelp(occurrence.id);
  const day = await deps.skillDays.find(childId, skill, date);
  const next = recordSkillCompletion(day, {
    familyId,
    childId,
    skill,
    date,
    withoutConfirmation: occurrence.status === 'completed',
    askedForHelp,
  });
  if (next !== day) await deps.skillDays.save(next);
  return grantAchievements(deps, { familyId, childId, at: credit.at, completedWithoutHelp: !askedForHelp });
}
