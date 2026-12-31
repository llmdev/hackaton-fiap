import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { completeOccurrenceUseCase } from '../../occurrence/use-cases/complete-occurrence.ts';
import { giveGiftUseCase } from '../../seeds/use-cases/give-gift.ts';
import { getChildProgressUseCase, getMyProgressUseCase } from './get-child-progress.ts';

describe('progresso da criança', () => {
  it('mostra saldo, pontos e nível por Habilidade, dias concluídos e Conquistas', async () => {
    const deps = await anaDay([taskInput('Arrumar a cama', { confirmation: { kind: 'autonomous' }, seeds: 4 })]);
    deps.skillDays.givePoints('ana', 'home', 6);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 2 });

    const progress = await getChildProgressUseCase(deps, { actor: mom, childId: 'ana' });

    expect(progress.seedBalance).toBe(6);
    expect(progress.completedDays).toBe(4);
    expect(progress.skills.find((skill) => skill.skill === 'home')).toEqual({ skill: 'home', points: 8, level: 2, levelStartsAt: 7, nextLevelAt: 21 });
    expect(progress.skills.find((skill) => skill.skill === 'studies')).toEqual({ skill: 'studies', points: 0, level: 1, levelStartsAt: 0, nextLevelAt: 7 });
    expect(progress.achievements.map((item) => item.badge.kind)).toEqual(['first-task', 'first-task-without-help', 'level-up']);
    expect(progress.upcomingAchievements).toContainEqual({ kind: 'level-up', skill: 'home', level: 3 });
    expect(progress.upcomingAchievements).not.toContainEqual({ kind: 'first-task' });
    expect(await getChildProgressUseCase(deps, { actor: ana, childId: 'ana' })).toEqual(progress);
  });

  it('Meu progresso: a criança da sessão vê o próprio; o responsável não usa este caminho', async () => {
    const deps = await anaDay([]);
    deps.skillDays.givePoints('ana', 'studies', 21);

    const mine = await getMyProgressUseCase(deps, ana);

    expect(mine.childId).toBe('ana');
    expect(mine.skills.find((skill) => skill.skill === 'studies')).toMatchObject({ level: 3, levelStartsAt: 21, nextLevelAt: 45 });
    await expect(getMyProgressUseCase(deps, mom)).rejects.toMatchObject({ code: 'access.child-only' });
  });

  it('CA-002-08: dados de outra família gravados com o mesmo id de criança não entram no progresso', async () => {
    const deps = await anaDay([]);
    deps.skillDays.givePoints('ana', 'home', 30, undefined, 'f2');

    const progress = await getMyProgressUseCase(deps, ana);

    expect(progress.skills.find((skill) => skill.skill === 'home')).toMatchObject({ points: 0, level: 1 });
    expect(progress.completedDays).toBe(0);
  });

  it('cada criança vê só o próprio progresso, e o responsável só o das crianças da família', async () => {
    const deps = await anaDay([]);
    const bia = { role: 'crianca', id: 'bia', familyId: 'f1' } as const;

    await expect(getChildProgressUseCase(deps, { actor: bia, childId: 'ana' })).rejects.toMatchObject({ code: 'access.other-child' });
    await expect(getChildProgressUseCase(deps, { actor: mom, childId: 'caio' })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });
});
