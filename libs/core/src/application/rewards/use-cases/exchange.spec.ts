import { ana, anaDay, dad, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { getChildProgressUseCase } from '../../progress/use-cases/get-child-progress.ts';
import { adjustSeedsUseCase } from '../../seeds/use-cases/adjust-seeds.ts';
import { giveGiftUseCase } from '../../seeds/use-cases/give-gift.ts';
import { createRewardUseCase } from './create-reward.ts';
import { approveExchangeUseCase, rejectExchangeUseCase } from './decide-exchange.ts';
import { requestExchangeUseCase } from './request-exchange.ts';

/** Ana com `balance` sementes (em Brindes de até 10) e uma Recompensa de 8 na loja. */
async function anaWithBalance(balance: number) {
  const deps = await anaDay([]);
  for (let left = balance; left > 0; left -= 10) {
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: Math.min(left, 10) });
  }
  const reward = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
  return { deps, reward };
}

async function progress(deps: Awaited<ReturnType<typeof anaDay>>) {
  return getChildProgressUseCase(deps, { actor: mom, childId: 'ana' });
}

describe('Pedido de troca', () => {
  it('CA-001-13: com saldo de 10, pedir uma Recompensa de 8 reserva 8 e o saldo disponível vira 2', async () => {
    const { deps, reward } = await anaWithBalance(10);

    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    expect(request).toMatchObject({ status: 'pending', seeds: 8, rewardName: 'Sorvete', childId: 'ana' });
    expect(await progress(deps)).toMatchObject({ seedBalance: 10, reservedSeeds: 8, availableSeeds: 2 });
  });

  it('CA-001-14: com saldo disponível de 2, pedir uma Recompensa de 8 é recusado por saldo insuficiente, com mensagem acolhedora', async () => {
    const { deps, reward } = await anaWithBalance(10);
    await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    await expect(requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k2' })).rejects.toMatchObject({
      code: 'exchange.insufficient-seeds',
      message: 'Faltam 6 sementes para Sorvete. Continue cuidando da sua rotina que você chega lá!',
    });
    expect(deps.exchangeRequests.requests).toHaveLength(1);
    expect(await progress(deps)).toMatchObject({ availableSeeds: 2 });
  });

  it('CA-001-15: o mesmo Pedido enviado duas vezes com a mesma chave vira um único pedido e uma única reserva', async () => {
    const { deps, reward } = await anaWithBalance(20);
    const command = { actor: ana, rewardId: reward.id, requestKey: 'k1' };

    const [first, second] = await Promise.all([requestExchangeUseCase(deps, command), requestExchangeUseCase(deps, command)]);
    const retry = await requestExchangeUseCase(deps, command);

    expect(second).toEqual(first);
    expect(retry).toEqual(first);
    expect(deps.exchangeRequests.requests).toHaveLength(1);
    expect(await progress(deps)).toMatchObject({ reservedSeeds: 8, availableSeeds: 12 });
  });

  it('CA-001-16: ao registrar a recusa de um Pedido, as sementes reservadas voltam ao saldo disponível', async () => {
    const { deps, reward } = await anaWithBalance(10);
    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    const rejected = await rejectExchangeUseCase(deps, { actor: mom, exchangeRequestId: request.id });

    expect(rejected).toMatchObject({ status: 'rejected', decidedBy: 'mom', decidedAt: deps.clock.now() });
    expect(await progress(deps)).toMatchObject({ seedBalance: 10, reservedSeeds: 0, availableSeeds: 10 });
  });

  it('aprovar debita a reserva uma única vez, mesmo com dois Responsáveis ao mesmo tempo', async () => {
    const { deps, reward } = await anaWithBalance(10);
    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    const [byMom, byDad] = await Promise.all([
      approveExchangeUseCase(deps, { actor: mom, exchangeRequestId: request.id }),
      approveExchangeUseCase(deps, { actor: dad, exchangeRequestId: request.id }),
    ]);

    expect(byDad).toEqual(byMom);
    expect(byMom).toMatchObject({ status: 'approved', decidedBy: 'mom' });
    expect(deps.seeds.entries.filter((entry) => entry.kind === 'exchange')).toHaveLength(1);
    expect(await progress(deps)).toMatchObject({ seedBalance: 2, reservedSeeds: 0, availableSeeds: 2 });
  });

  it('a primeira troca aprovada rende a Conquista "Primeira troca" uma única vez; a recusa não rende', async () => {
    const { deps, reward } = await anaWithBalance(20);
    const rejected = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k0' });
    await rejectExchangeUseCase(deps, { actor: mom, exchangeRequestId: rejected.id });
    expect(await deps.achievements.listByChild('ana')).toEqual([]);

    const first = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });
    const second = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k2' });
    await Promise.all([
      approveExchangeUseCase(deps, { actor: mom, exchangeRequestId: first.id }),
      approveExchangeUseCase(deps, { actor: dad, exchangeRequestId: first.id }),
    ]);
    await approveExchangeUseCase(deps, { actor: mom, exchangeRequestId: second.id });

    expect(await deps.achievements.listByChild('ana')).toEqual([
      { familyId: 'f1', childId: 'ana', badge: { kind: 'first-exchange' }, earnedAt: deps.clock.now() },
    ]);
  });

  it('uma decisão contrária a outra já registrada avisa que o Pedido já foi decidido', async () => {
    const { deps, reward } = await anaWithBalance(10);
    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });
    await rejectExchangeUseCase(deps, { actor: mom, exchangeRequestId: request.id });

    await expect(approveExchangeUseCase(deps, { actor: dad, exchangeRequestId: request.id })).rejects.toMatchObject({ code: 'exchange.already-decided' });
    expect(await progress(deps)).toMatchObject({ seedBalance: 10, availableSeeds: 10 });
  });

  it('um Ajuste de débito não consome sementes reservadas', async () => {
    const { deps, reward } = await anaWithBalance(10);
    await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    await expect(
      adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'debit', seeds: 3, reason: 'brinde lançado duas vezes' }),
    ).rejects.toMatchObject({ code: 'seeds.adjustment-exceeds-balance' });
    await adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'debit', seeds: 2, reason: 'brinde lançado duas vezes' });
    expect(await progress(deps)).toMatchObject({ seedBalance: 8, availableSeeds: 0 });
  });

  it('só a criança pede, só um Responsável da família cadastra e decide, e nada atravessa famílias', async () => {
    const { deps, reward } = await anaWithBalance(10);
    const stranger: Actor = { role: 'responsavel', id: 'x', familyId: 'f2' };
    const otherChild: Actor = { role: 'crianca', id: 'zeca', familyId: 'f2' };
    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    await expect(requestExchangeUseCase(deps, { actor: mom, rewardId: reward.id, requestKey: 'k2' })).rejects.toMatchObject({ code: 'access.child-only' });
    await expect(requestExchangeUseCase(deps, { actor: otherChild, rewardId: reward.id, requestKey: 'k3' })).rejects.toMatchObject({ code: 'reward.not-found' });
    await expect(createRewardUseCase(deps, { actor: ana, name: 'Bala', seeds: 1 })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(approveExchangeUseCase(deps, { actor: ana, exchangeRequestId: request.id })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(rejectExchangeUseCase(deps, { actor: stranger, exchangeRequestId: request.id })).rejects.toMatchObject({ code: 'exchange.not-found' });
    expect(await progress(deps)).toMatchObject({ reservedSeeds: 8 });
  });
});
