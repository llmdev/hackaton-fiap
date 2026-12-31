import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import { assertGuardianOfChild } from './child-access.ts';
import { loadSkillsAndAchievements, type SkillsAndAchievements, type SkillsAndAchievementsDeps } from './skill-progress.ts';

export interface ChildSkillsDeps extends SkillsAndAchievementsDeps {
  readonly children: ChildDirectory;
}

/** Habilidades e Conquistas de uma criança, para o Responsável da Família dela (painel web). */
export async function getChildSkillsUseCase(
  deps: ChildSkillsDeps,
  command: { readonly actor: Actor; readonly childId: string },
): Promise<SkillsAndAchievements> {
  const { actor, childId } = command;
  await assertGuardianOfChild(deps.children, actor, childId);
  return loadSkillsAndAchievements(deps, actor.familyId, childId);
}

/**
 * Seção "Habilidades" do painel: Habilidades e Conquistas de cada criança da Família do Responsável, na
 * ordem do cadastro. Só o Responsável chama; a Criança recebe `access.child-not-allowed`.
 */
export async function listFamilySkillsUseCase(deps: ChildSkillsDeps, actor: Actor): Promise<SkillsAndAchievements[]> {
  assertGuardianOfFamily(actor, actor.familyId);
  const childIds = await deps.children.listChildIds(actor.familyId);
  return Promise.all(childIds.map((childId) => loadSkillsAndAchievements(deps, actor.familyId, childId)));
}
