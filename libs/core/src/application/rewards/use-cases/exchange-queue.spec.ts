import { ana, anaDay, dad, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { giveGiftUseCase } from '../../seeds/use-cases/give-gift.ts';
import { createRewardUseCase } from './create-reward.ts';
import { approveExchangeUseCase, rejectExchangeUseCase } from './decide-exchange.ts';
import { listExchangeQueueUseCase } from './exchange-queue.ts';
import { requestExchangeUseCase } from './request-exchange.ts';

/** Ana com 10 sementes pede três vezes uma Recompensa de 1, com 5 minutos entre os pedidos. */
async function threeRequests() {
  const deps = await anaDay([]);
  await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 10 });
  const reward = await createRewardUseCase(deps, { actor: mom, name: 'Figurinha', seeds: 1 });
  const requests = [];
  for (const key of ['k1', 'k2', 'k3']) {
    requests.push(await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: key }));
    deps.clock.advanceMinutes(5);
  }
  return { deps, ids: requests.map((request) => request.id) };
}

describe('Fila de Pedidos de troca', () => {
  it('mostra ao Responsável os Pedidos que aguardam, do mais antigo para o mais novo', async () => {
    const { deps, ids } = await threeRequests();

    expect((await listExchangeQueueUseCase(deps, { actor: dad })).map((request) => request.id)).toEqual(ids);
  });

  it('CA-001-16: o Pedido recusado sai da fila e aparece entre os recusados; os decididos vêm do mais recente', async () => {
    const { deps, ids } = await threeRequests();
    const [first, second, third] = ids as [string, string, string];
    await rejectExchangeUseCase(deps, { actor: mom, exchangeRequestId: first });
    deps.clock.advanceMinutes(5);
    await approveExchangeUseCase(deps, { actor: mom, exchangeRequestId: third });
    deps.clock.advanceMinutes(5);
    await approveExchangeUseCase(deps, { actor: mom, exchangeRequestId: second });

    expect((await listExchangeQueueUseCase(deps, { actor: mom })).map((request) => request.id)).toEqual([]);
    expect((await listExchangeQueueUseCase(deps, { actor: mom, status: 'rejected' })).map((request) => request.id)).toEqual([first]);
    expect((await listExchangeQueueUseCase(deps, { actor: mom, status: 'approved' })).map((request) => request.id)).toEqual([second, third]);
  });

  it('só Responsável vê a fila, e só a da própria Família', async () => {
    const { deps } = await threeRequests();
    const stranger: Actor = { role: 'responsavel', id: 'x', familyId: 'f2' };

    await expect(listExchangeQueueUseCase(deps, { actor: ana })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    expect(await listExchangeQueueUseCase(deps, { actor: stranger })).toEqual([]);
  });
});
