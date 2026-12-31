import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { giveGiftUseCase } from '../../seeds/use-cases/give-gift.ts';
import { createRewardUseCase } from './create-reward.ts';
import { archiveRewardUseCase } from './manage-rewards.ts';
import { rejectExchangeUseCase } from './decide-exchange.ts';
import { requestExchangeUseCase } from './request-exchange.ts';
import { getShopUseCase } from './shop.ts';

describe('Loja de trocas', () => {
  it('CA-001-13: com saldo de 10 e um Pedido de 8, a loja mostra 8 reservadas, 2 disponíveis e quanto falta para cada Recompensa', async () => {
    const deps = await anaDay([]);
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 10 });
    const sorvete = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
    await createRewardUseCase(deps, { actor: mom, name: 'Figurinha', seeds: 2 });
    const cinema = await createRewardUseCase(deps, { actor: mom, name: 'Cinema', seeds: 30 });
    await archiveRewardUseCase(deps, { actor: mom, rewardId: cinema.id });
    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: sorvete.id, requestKey: 'k1' });

    const shop = await getShopUseCase(deps, { actor: ana });

    expect(shop).toMatchObject({ seedBalance: 10, reservedSeeds: 8, availableSeeds: 2 });
    expect(shop.rewards).toEqual([
      { id: expect.any(String), name: 'Figurinha', seeds: 2, missingSeeds: 0 },
      { id: sorvete.id, name: 'Sorvete', seeds: 8, missingSeeds: 6 },
    ]);
    expect(shop.requests).toEqual([request]);
  });

  it('CA-001-16: depois da recusa, a reserva volta ao saldo disponível da loja, e os Pedidos vêm do mais recente', async () => {
    const deps = await anaDay([]);
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 10 });
    const reward = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
    const first = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });
    await rejectExchangeUseCase(deps, { actor: mom, exchangeRequestId: first.id });
    deps.clock.advanceMinutes(5);
    const second = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k2' });

    const shop = await getShopUseCase(deps, { actor: ana });

    expect(shop).toMatchObject({ seedBalance: 10, reservedSeeds: 8, availableSeeds: 2 });
    expect(shop.requests.map((request) => request.id)).toEqual([second.id, first.id]);
  });

  it('só a própria criança abre a loja, e vê só o que é da Família dela', async () => {
    const deps = await anaDay([]);
    await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
    const otherChild: Actor = { role: 'crianca', id: 'zeca', familyId: 'f2' };

    await expect(getShopUseCase(deps, { actor: mom })).rejects.toMatchObject({ code: 'access.child-only' });
    expect(await getShopUseCase(deps, { actor: otherChild })).toEqual({ seedBalance: 0, reservedSeeds: 0, availableSeeds: 0, rewards: [], requests: [] });
  });
});
