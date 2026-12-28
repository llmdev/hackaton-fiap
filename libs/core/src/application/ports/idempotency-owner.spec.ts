// Os casos de uso com efeito passam o dono da chave de idempotência (ADR-0034): a Família e a criança cujo
// saldo ou estado muda. O adaptador do banco usa a criança para serializar as escritas dela.
import { ana, anaDay, dad, mom } from '../../adapters/in-memory/occurrence-scenario.ts';
import { RecordingTimeUpAlerts } from '../../adapters/in-memory/recording-time-up-alerts.ts';
import { taskInput } from '../../adapters/in-memory/task-scenario.ts';
import { completeOccurrenceUseCase } from '../occurrence/use-cases/complete-occurrence.ts';
import { confirmOccurrenceUseCase } from '../occurrence/use-cases/confirm-occurrence.ts';
import { startOccurrenceUseCase } from '../occurrence/use-cases/occurrence-progress.ts';
import { registerTimeUpUseCase } from '../occurrence/use-cases/register-time-up.ts';
import { requestReviewUseCase } from '../occurrence/use-cases/request-review.ts';
import { createRewardUseCase } from '../rewards/use-cases/create-reward.ts';
import { approveExchangeUseCase, rejectExchangeUseCase } from '../rewards/use-cases/decide-exchange.ts';
import { requestExchangeUseCase } from '../rewards/use-cases/request-exchange.ts';
import { giveGiftUseCase } from '../seeds/use-cases/give-gift.ts';

const anaOwner = { familyId: 'f1', childId: 'ana' };

describe('dono da chave de idempotência', () => {
  it('concluir, confirmar e pedir revisão passam a Família e a criança da Ocorrência', async () => {
    const deps = await anaDay([
      taskInput('Arrumar a mochila', { confirmation: { kind: 'guardian' }, seeds: 3 }),
      taskInput('Guardar os brinquedos', { confirmation: { kind: 'guardian' }, seeds: 2 }),
    ]);
    const first = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    const second = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });
    await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: first.id });
    await requestReviewUseCase(deps, { actor: dad, occurrenceId: second.id, comment: 'Faltou a caixa' });

    expect([...deps.idempotency.owners.values()]).toEqual([anaOwner, anaOwner, anaOwner, anaOwner]);
  });

  it('tempo esgotado passa a criança que está na tarefa', async () => {
    const deps = { ...(await anaDay([taskInput('Videogame', { timing: { kind: 'max', limitMinutes: 60 } })])), alerts: new RecordingTimeUpAlerts() };
    const command = { actor: ana, taskId: 'id-1' };
    await startOccurrenceUseCase(deps, command);
    deps.clock.advanceMinutes(60);

    await registerTimeUpUseCase(deps, command);

    expect([...deps.idempotency.owners.values()]).toEqual([anaOwner]);
  });

  it('pedir, aprovar e recusar uma troca passam a Família e a criança do Pedido', async () => {
    const deps = await anaDay([]);
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 10 });
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 10 });
    const reward = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
    const first = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });
    const second = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k2' });
    deps.idempotency.owners.clear();

    await approveExchangeUseCase(deps, { actor: mom, exchangeRequestId: first.id });
    await rejectExchangeUseCase(deps, { actor: dad, exchangeRequestId: second.id });

    expect([...deps.idempotency.owners.values()]).toEqual([anaOwner, anaOwner]);
  });
});
