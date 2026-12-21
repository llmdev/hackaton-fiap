import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { completeOccurrenceUseCase } from '../../occurrence/use-cases/complete-occurrence.ts';
import { giveGiftUseCase } from '../../seeds/use-cases/give-gift.ts';
import { getChildProgressUseCase } from './get-child-progress.ts';

describe('progresso da criança', () => {
  it('mostra saldo, pontos e nível por Habilidade, dias concluídos e Conquistas', async () => {
    const deps = await anaDay([taskInput('Arrumar a cama', { confirmation: { kind: 'autonomous' }, seeds: 4 })]);
    deps.skillDays.givePoints('ana', 'home', 6);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 2 });

    const progress = await getChildProgressUseCase(deps, { actor: mom, childId: 'ana' });

    expect(progress.seedBalance).toBe(6);
    expect(progress.completedDays).toBe(4);
    expect(progress.skills.find((skill) => skill.skill === 'home')).toEqual({ skill: 'home', points: 8, level: 2, nextLevelAt: 21 });
    expect(progress.skills.find((skill) => skill.skill === 'studies')).toEqual({ skill: 'studies', points: 0, level: 1, nextLevelAt: 7 });
    expect(progress.achievements.map((item) => item.badge.kind)).toEqual(['first-task', 'first-task-without-help', 'level-up']);
    expect(await getChildProgressUseCase(deps, { actor: ana, childId: 'ana' })).toEqual(progress);
  });

  it('cada criança vê só o próprio progresso, e o responsável só o das crianças da família', async () => {
    const deps = await anaDay([]);
    const bia = { role: 'crianca', id: 'bia', familyId: 'f1' } as const;

    await expect(getChildProgressUseCase(deps, { actor: bia, childId: 'ana' })).rejects.toMatchObject({ code: 'access.other-child' });
    await expect(getChildProgressUseCase(deps, { actor: mom, childId: 'caio' })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });
});
