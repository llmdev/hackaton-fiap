import { ana, chatDay, mom } from '../../../adapters/in-memory/chat-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { createAdjustment } from '../../../domain/seeds/entities/seed-entry.ts';
import { createReward } from '../../../domain/rewards/entities/reward.ts';
import { requestExchange } from '../../../domain/rewards/entities/exchange-request.ts';
import { masteryPointsOf } from '../../../domain/progress/rules/skill-mastery.ts';
import { completeOccurrenceUseCase } from '../../occurrence/use-cases/complete-occurrence.ts';
import { pauseOccurrenceUseCase, startOccurrenceUseCase } from '../../occurrence/use-cases/occurrence-progress.ts';
import { askHelpUseCase } from './ask-help.ts';
import { listMessagesUseCase } from './list-messages.ts';
import { resolveHelpUseCase } from './resolve-help.ts';

const homework = taskInput('Lição de casa', {
  skill: 'studies',
  steps: ['Abrir o caderno', 'Ler o exercício', 'Resolver', 'Conferir'],
  confirmation: { kind: 'autonomous' },
});
const occurrenceId = 'id-1@2026-12-17';
const fromTask = (step: number | null = null) => ({ kind: 'task', taskId: 'id-1', step }) as const;

describe('pedir ajuda', () => {
  it('CA-004-09: na etapa 2 de 4, abre o pedido ligado à Ocorrência e à etapa, com mensagem de sistema e cartão para o Responsável', async () => {
    const deps = await chatDay([homework]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    const result = await askHelpUseCase(deps, { actor: ana, source: fromTask(2) });

    expect(result).toMatchObject({ created: true, guardianNames: ['Mãe', 'Pai'] });
    expect(result.request).toMatchObject({
      status: 'open',
      occurrence: { occurrenceId, taskTitle: 'Lição de casa', step: { number: 2, total: 4, description: 'Ler o exercício' } },
    });
    const page = await listMessagesUseCase(deps, { actor: mom, childId: 'ana' });
    expect(page.messages).toEqual([expect.objectContaining({ kind: 'system', text: 'Ana pediu ajuda em Lição de casa, etapa 2 de 4' })]);
    expect(page.openHelpRequests).toEqual([result.request]);
    expect(deps.notices.notices).toEqual([{ kind: 'help-asked', request: result.request }]);
  });

  it('CA-004-10: pedir ajuda e resolver não mudam o estado da Ocorrência, o saldo nem a reserva', async () => {
    const deps = await chatDay([homework]);
    const at = deps.clock.now();
    await deps.seeds.add(createAdjustment({ id: 'adj', familyId: 'f1', childId: 'ana', direction: 'credit', seeds: 12, reason: 'início', by: 'mom', at }, 0));
    const reward = createReward({ id: 'sorvete', familyId: 'f1', name: 'Sorvete', seeds: 3 });
    await deps.exchangeRequests.save(requestExchange({ id: 'troca', childId: 'ana', requestKey: 'r1', reward, at }, 12));
    const started = await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    const seedsBefore = structuredClone(deps.seeds.entries);
    const requestsBefore = structuredClone(deps.exchangeRequests.requests);

    const { request } = await askHelpUseCase(deps, { actor: ana, source: fromTask(1) });
    await resolveHelpUseCase(deps, { actor: mom, helpRequestId: request.id });

    expect(await deps.occurrences.findById(started.id)).toEqual(started);
    expect(deps.seeds.entries).toEqual(seedsBefore);
    expect(deps.exchangeRequests.requests).toEqual(requestsBefore);
    expect(deps.seeds.balanceOf('ana')).toBe(12);
  });

  it('CA-004-11: pedido resolvido numa Ocorrência de Casa: conclui com as sementes completas e 1 ponto de domínio, não 2', async () => {
    const deps = await chatDay([taskInput('Lavar a louça', { skill: 'home', seeds: 4, confirmation: { kind: 'autonomous' } })]);
    const { request } = await askHelpUseCase(deps, { actor: ana, source: fromTask() });
    await resolveHelpUseCase(deps, { actor: mom, helpRequestId: request.id });
    expect(await deps.helpRequests.askedForHelp(occurrenceId)).toBe(true);

    const occurrence = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(occurrence.status).toBe('completed');
    expect(deps.seeds.balanceOf('ana')).toBe(4);
    expect(masteryPointsOf(await deps.skillDays.listByChild('ana'), 'home')).toBe(1);
  });

  it('CA-004-12: pedir de novo com um pedido aberto não cria outro; depois de resolvido, um novo é aberto', async () => {
    const deps = await chatDay([homework]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    const first = await askHelpUseCase(deps, { actor: ana, source: fromTask(1) });
    const again = await askHelpUseCase(deps, { actor: ana, source: fromTask(3) });
    const fromChat = await askHelpUseCase(deps, { actor: ana, source: { kind: 'chat' } });

    expect(again).toMatchObject({ created: false, request: first.request });
    expect(fromChat).toMatchObject({ created: false, request: first.request });
    expect(deps.helpRequests.requests).toHaveLength(1);
    expect(deps.conversations.messages.filter((message) => message.kind === 'system')).toHaveLength(1);

    await resolveHelpUseCase(deps, { actor: mom, helpRequestId: first.request.id });
    const next = await askHelpUseCase(deps, { actor: ana, source: fromTask(2) });

    expect(next.created).toBe(true);
    expect(next.request.id).not.toBe(first.request.id);
    expect(deps.helpRequests.requests.filter((request) => request.status === 'open')).toEqual([next.request]);
  });

  it('CA-004-13: em Pendente e Pausada o pedido é aceito e o estado não muda', async () => {
    const deps = await chatDay([homework, taskInput('Arrumar a mochila')]);

    await askHelpUseCase(deps, { actor: ana, source: fromTask() });
    expect(await deps.occurrences.findById(occurrenceId)).toMatchObject({ status: 'pending' });

    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });
    const paused = await pauseOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });
    const result = await askHelpUseCase(deps, { actor: ana, source: { kind: 'task', taskId: 'id-2', step: null } });

    expect(result.created).toBe(true);
    expect(await deps.occurrences.findById(paused.id)).toEqual(paused);
  });

  it('CA-004-13: em Aguardando confirmação ou Concluída o pedido é recusado e nada é gravado', async () => {
    const deps = await chatDay([homework, taskInput('Arrumar a mochila', { confirmation: { kind: 'guardian' } })]);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });

    for (const taskId of ['id-1', 'id-2']) {
      await expect(askHelpUseCase(deps, { actor: ana, source: { kind: 'task', taskId, step: null } })).rejects.toMatchObject({
        code: 'help.occurrence-closed',
      });
    }
    expect(deps.helpRequests.requests).toEqual([]);
    expect(deps.conversations.messages).toEqual([]);
  });

  it('CA-004-14: pela Conversa, sem Ocorrência Em andamento ou Pausada, abre um pedido sem Ocorrência', async () => {
    const deps = await chatDay([homework]);

    const result = await askHelpUseCase(deps, { actor: ana, source: { kind: 'chat' } });
    const again = await askHelpUseCase(deps, { actor: ana, source: { kind: 'chat' } });

    expect(result).toMatchObject({ created: true, request: { occurrence: null } });
    expect(again).toMatchObject({ created: false, request: result.request });
    expect(deps.conversations.messages).toEqual([expect.objectContaining({ text: 'Ana pediu ajuda' })]);
  });

  it('CA-004-14: pela Conversa, com duas Ocorrências Em andamento, liga à iniciada por último', async () => {
    const deps = await chatDay([homework, taskInput('Arrumar a mochila')]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });
    deps.clock.advanceMinutes(5);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    const { request } = await askHelpUseCase(deps, { actor: ana, source: { kind: 'chat' } });

    expect(request.occurrence).toMatchObject({ occurrenceId, taskTitle: 'Lição de casa', step: null });
  });

  it('etapa que não existe na Tarefa é recusada', async () => {
    const deps = await chatDay([homework]);

    await expect(askHelpUseCase(deps, { actor: ana, source: fromTask(5) })).rejects.toMatchObject({ code: 'help.step-invalid' });
    expect(deps.helpRequests.requests).toEqual([]);
  });

  it('só a Criança pede ajuda', async () => {
    const deps = await chatDay([homework]);

    await expect(askHelpUseCase(deps, { actor: mom, source: { kind: 'chat' } })).rejects.toMatchObject({ code: 'access.child-only' });
  });
});
