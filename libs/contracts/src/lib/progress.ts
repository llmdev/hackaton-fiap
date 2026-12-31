import type { AchievementBadge } from '@rotininha/core';
import { z } from 'zod';
import { skillLevelSchema, skillSchema } from './task.ts';

// "Meu progresso" da criança e a seção Habilidades do painel do responsável (issue #22, spec 001).
// Nível, pontos e quais Conquistas faltam são calculados no core; aqui só a forma dos dados.

// Marcos de dias (`COMPLETED_DAYS_MILESTONES`) e níveis a que se sobe (Muda a Floresta). O `satisfies` abaixo
// quebra o typecheck se a lista fixa do core mudar sem o contrato acompanhar.
const completedDaysMilestoneSchema = z.union([z.literal(10), z.literal(30), z.literal(100)]);
const reachedLevelSchema = z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);

/** Uma Conquista da lista fixa (`AchievementBadge` do core). */
export const achievementBadgeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('first-task') }),
  z.object({ kind: z.literal('first-task-without-help') }),
  z.object({ kind: z.literal('first-exchange') }),
  z.object({ kind: z.literal('completed-days'), days: completedDaysMilestoneSchema }),
  z.object({ kind: z.literal('level-up'), skill: skillSchema, level: reachedLevelSchema }),
]) satisfies z.ZodType<AchievementBadge>;

export type AchievementBadgeDto = z.infer<typeof achievementBadgeSchema>;

export const earnedAchievementSchema = z.object({
  badge: achievementBadgeSchema,
  earnedAt: z.iso.datetime(),
});

export type EarnedAchievementDto = z.infer<typeof earnedAchievementSchema>;

/** Nível e pontos de domínio numa Habilidade; a barra vai de `levelStartsAt` a `nextLevelAt`. */
export const skillProgressSchema = z.object({
  skill: skillSchema,
  points: z.number().int().nonnegative(),
  level: skillLevelSchema,
  levelStartsAt: z.number().int().nonnegative(),
  /** `null` em Floresta, o último nível. */
  nextLevelAt: z.number().int().positive().nullable(),
});

export type SkillProgressDto = z.infer<typeof skillProgressSchema>;

/** Habilidades e Conquistas de uma criança (sem sementes). */
export const childSkillsSchema = z.object({
  childId: z.string(),
  skills: z.array(skillProgressSchema).length(6),
  completedDays: z.number().int().nonnegative(),
  achievements: z.array(earnedAchievementSchema),
  upcomingAchievements: z.array(achievementBadgeSchema),
});

export type ChildSkillsDto = z.infer<typeof childSkillsSchema>;

/** GET /api/eu/progresso: "Meu progresso" da criança da sessão, com o saldo e as reservas. */
export const childProgressResponseSchema = childSkillsSchema.extend({
  seedBalance: z.number().int(),
  reservedSeeds: z.number().int().nonnegative(),
  availableSeeds: z.number().int(),
});

export type ChildProgressResponseDto = z.infer<typeof childProgressResponseSchema>;

/** Seção Habilidades do painel web: cada criança da Família do responsável. */
export const familySkillsResponseSchema = z.object({
  children: z.array(childSkillsSchema),
});

export type FamilySkillsResponseDto = z.infer<typeof familySkillsResponseSchema>;
