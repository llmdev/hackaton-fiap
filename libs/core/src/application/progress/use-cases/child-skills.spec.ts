import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { getChildSkillsUseCase, listFamilySkillsUseCase } from './child-skills.ts';

describe('Habilidades da criança no painel do responsável', () => {
  it('CA-001-12: com 21 pontos em Casa, o responsável vê Arbusto e a Conquista de subir de nível', async () => {
    const deps = await anaDay([]);
    deps.skillDays.givePoints('ana', 'home', 21);
    await deps.achievements.add({ familyId: 'f1', childId: 'ana', badge: { kind: 'level-up', skill: 'home', level: 3 }, earnedAt: new Date() });

    const skills = await getChildSkillsUseCase(deps, { actor: mom, childId: 'ana' });

    expect(skills.skills.find((skill) => skill.skill === 'home')).toEqual({ skill: 'home', points: 21, level: 3, levelStartsAt: 21, nextLevelAt: 45 });
    expect(skills.achievements.map((item) => item.badge)).toEqual([{ kind: 'level-up', skill: 'home', level: 3 }]);
    expect(skills.upcomingAchievements).toContainEqual({ kind: 'level-up', skill: 'home', level: 4 });
    expect(skills).not.toHaveProperty('seedBalance');
  });

  it('lista as crianças da família na ordem do cadastro, cada uma com as 6 Habilidades', async () => {
    const deps = await anaDay([]);
    deps.skillDays.givePoints('bia', 'movement', 7);

    const family = await listFamilySkillsUseCase(deps, mom);

    expect(family.map((child) => child.childId)).toEqual(['ana', 'bia']);
    expect(family[1]?.skills).toHaveLength(6);
    expect(family[1]?.skills.find((skill) => skill.skill === 'movement')).toMatchObject({ level: 2 });
  });

  it('CA-002-08: a criança não abre o painel, e o responsável não vê criança de outra família', async () => {
    const deps = await anaDay([]);
    const otherGuardian = { role: 'responsavel', id: 'zeca', familyId: 'f2' } as const;

    await expect(getChildSkillsUseCase(deps, { actor: ana, childId: 'ana' })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(listFamilySkillsUseCase(deps, ana)).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(getChildSkillsUseCase(deps, { actor: mom, childId: 'caio' })).rejects.toMatchObject({ code: 'child.not-in-family' });
    await expect(getChildSkillsUseCase(deps, { actor: otherGuardian, childId: 'ana' })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });
});
