import { childProgressResponseSchema, familySkillsResponseSchema } from './progress.ts';

const skills = ['self-care', 'organization', 'studies', 'home', 'social', 'movement'].map((skill) => ({
  skill,
  points: skill === 'home' ? 21 : 0,
  level: skill === 'home' ? 3 : 1,
  levelStartsAt: skill === 'home' ? 21 : 0,
  nextLevelAt: skill === 'home' ? 45 : 7,
}));

const progress = {
  childId: 'ana',
  skills,
  completedDays: 30,
  achievements: [
    { badge: { kind: 'level-up', skill: 'home', level: 3 }, earnedAt: '2027-01-10T12:00:00.000Z' },
    { badge: { kind: 'completed-days', days: 30 }, earnedAt: '2027-01-10T12:00:00.000Z' },
  ],
  upcomingAchievements: [{ kind: 'first-exchange' }, { kind: 'completed-days', days: 100 }],
  seedBalance: 10,
  reservedSeeds: 8,
  availableSeeds: 2,
};

describe('schemas do Meu progresso e da seção Habilidades', () => {
  it('aceita o progresso com Habilidades, Conquistas obtidas e as que faltam (CA-001-12, CA-001-21)', () => {
    expect(childProgressResponseSchema.parse(progress)).toEqual(progress);
  });

  it('aceita Floresta sem próximo nível', () => {
    const forest = { ...progress, skills: skills.map((item) => ({ ...item, level: 5, levelStartsAt: 80, nextLevelAt: null })) };

    expect(childProgressResponseSchema.safeParse(forest).success).toBe(true);
  });

  it('recusa Conquista fora da lista fixa, subida para Broto e menos de 6 Habilidades', () => {
    expect(childProgressResponseSchema.safeParse({ ...progress, upcomingAchievements: [{ kind: 'completed-days', days: 20 }] }).success).toBe(false);
    expect(childProgressResponseSchema.safeParse({ ...progress, upcomingAchievements: [{ kind: 'level-up', skill: 'home', level: 1 }] }).success).toBe(false);
    expect(childProgressResponseSchema.safeParse({ ...progress, skills: skills.slice(1) }).success).toBe(false);
  });

  it('o painel recebe as crianças sem sementes', () => {
    const parsed = familySkillsResponseSchema.parse({ children: [progress] });

    expect(parsed.children[0]).not.toHaveProperty('seedBalance');
  });
});
