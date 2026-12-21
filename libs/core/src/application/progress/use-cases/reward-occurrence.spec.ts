import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { achievementKey } from '../../../domain/progress/entities/achievement.ts';
import { masteryPointsOf } from '../../../domain/progress/rules/skill-mastery.ts';
import { completeOccurrenceUseCase } from '../../occurrence/use-cases/complete-occurrence.ts';
import { confirmOccurrenceUseCase } from '../../occurrence/use-cases/confirm-occurrence.ts';
import { skillLevelOf } from './reward-occurrence.ts';

const autonomous = { confirmation: { kind: 'autonomous' } } as const;

async function pointsOf(deps: Awaited<ReturnType<typeof anaDay>>, skill: 'home' | 'studies') {
  return masteryPointsOf(await deps.skillDays.listByChild('ana'), skill);
}

describe('recompensa da Ocorrência concluída', () => {
  it('CA-001-10: 5 Ocorrências de Casa concluídas no dia, sem confirmação e sem ajuda, rendem 2 pontos de domínio em Casa, não 10', async () => {
    const deps = await anaDay(Array.from({ length: 5 }, (_, index) => taskInput(`Casa ${index + 1}`, { ...autonomous, seeds: 2 })));

    for (let index = 1; index <= 5; index += 1) {
      await completeOccurrenceUseCase(deps, { actor: ana, taskId: `id-${index}` });
    }

    expect(await pointsOf(deps, 'home')).toBe(2);
    expect(deps.seeds.balanceOf('ana')).toBe(10);
  });

  it('CA-001-11: pediu ajuda na única Ocorrência de Estudos do dia: recebe as sementes completas e 1 ponto de domínio', async () => {
    const deps = await anaDay([taskInput('Lição de casa', { ...autonomous, skill: 'studies', seeds: 6 })]);
    deps.helpRequests.ask('id-1@2026-12-17');

    const occurrence = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(occurrence.status).toBe('completed');
    expect(deps.seeds.balanceOf('ana')).toBe(6);
    expect(await pointsOf(deps, 'studies')).toBe(1);
    expect(deps.achievements.achievements.map((item) => achievementKey(item.badge))).toEqual(['first-task']);
  });

  it('CA-001-12: com 20 pontos de domínio, ganhar mais 1 sobe para Arbusto e dá a Conquista de subir de nível', async () => {
    const deps = await anaDay([taskInput('Lavar a louça', { confirmation: { kind: 'guardian' }, seeds: 3 })]);
    deps.skillDays.givePoints('ana', 'home', 20);
    expect(await skillLevelOf(deps.skillDays, 'ana', 'home')).toBe(2);

    const awaiting = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: awaiting.id });

    expect(await pointsOf(deps, 'home')).toBe(21);
    expect(await skillLevelOf(deps.skillDays, 'ana', 'home')).toBe(3);
    expect(deps.achievements.achievements).toContainEqual({
      familyId: 'f1',
      childId: 'ana',
      badge: { kind: 'level-up', skill: 'home', level: 3 },
      earnedAt: deps.clock.now(),
    });
  });

  it('a primeira tarefa sem ajuda vira Conquista; Aguardando confirmação ainda não rende nada', async () => {
    const deps = await anaDay([taskInput('Arrumar a mochila', { confirmation: { kind: 'guardian' } })]);

    const awaiting = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    expect(await deps.skillDays.listByChild('ana')).toEqual([]);
    expect(deps.achievements.achievements).toEqual([]);

    await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: awaiting.id });
    expect(await pointsOf(deps, 'home')).toBe(1);
    expect(deps.achievements.achievements.map((item) => achievementKey(item.badge))).toEqual(['first-task', 'first-task-without-help']);
  });

  it('confirmar duas vezes não soma pontos nem Conquistas de novo', async () => {
    const deps = await anaDay([taskInput('Arrumar a mochila', { confirmation: { kind: 'guardian' } })]);
    const awaiting = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: awaiting.id });
    await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: awaiting.id });

    expect(await pointsOf(deps, 'home')).toBe(1);
    expect(deps.achievements.achievements).toHaveLength(2);
    expect(deps.seeds.credits).toHaveLength(1);
  });
});
