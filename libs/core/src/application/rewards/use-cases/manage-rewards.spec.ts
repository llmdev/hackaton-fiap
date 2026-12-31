import { ana, anaDay, dad, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { createRewardUseCase } from './create-reward.ts';
import { approveExchangeUseCase } from './decide-exchange.ts';
import { archiveRewardUseCase, editRewardUseCase, getRewardUseCase, listRewardsUseCase } from './manage-rewards.ts';
import { requestExchangeUseCase } from './request-exchange.ts';
import { giveGiftUseCase } from '../../seeds/use-cases/give-gift.ts';

const stranger: Actor = { role: 'responsavel', id: 'x', familyId: 'f2' };

describe('Recompensas do Responsável', () => {
  it('lista as Recompensas ativas da Família, do custo menor para o maior', async () => {
    const deps = await anaDay([]);
    await createRewardUseCase(deps, { actor: mom, name: 'Cinema', seeds: 30 });
    await createRewardUseCase(deps, { actor: dad, name: 'Sorvete', seeds: 8 });
    await createRewardUseCase(deps, { actor: stranger, name: 'Bala', seeds: 1 });

    expect((await listRewardsUseCase(deps, { actor: mom })).map((reward) => reward.name)).toEqual(['Sorvete', 'Cinema']);
  });

  it('edita nome e custo, e um Pedido já feito guarda o nome e o custo do momento do pedido (CA-001-13)', async () => {
    const deps = await anaDay([]);
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 10 });
    const reward = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    const edited = await editRewardUseCase(deps, { actor: dad, rewardId: reward.id, changes: { name: 'Picolé', seeds: 5 } });

    expect(edited).toMatchObject({ name: 'Picolé', seeds: 5 });
    expect(await getRewardUseCase(deps, { actor: mom, rewardId: reward.id })).toEqual(edited);
    expect(await deps.exchangeRequests.findById(request.id)).toMatchObject({ rewardName: 'Sorvete', seeds: 8 });
  });

  it('remover arquiva: some da lista, não se pede mais, e o Pedido que aguarda ainda pode ser aprovado', async () => {
    const deps = await anaDay([]);
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 10 });
    const reward = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
    const request = await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    await archiveRewardUseCase(deps, { actor: mom, rewardId: reward.id });

    expect(await listRewardsUseCase(deps, { actor: mom })).toEqual([]);
    expect(deps.rewards.rewards[0]).toMatchObject({ archivedAt: deps.clock.now() });
    await expect(getRewardUseCase(deps, { actor: mom, rewardId: reward.id })).rejects.toMatchObject({ code: 'reward.not-found' });
    await expect(editRewardUseCase(deps, { actor: mom, rewardId: reward.id, changes: { seeds: 1 } })).rejects.toMatchObject({ code: 'reward.not-found' });
    await expect(archiveRewardUseCase(deps, { actor: mom, rewardId: reward.id })).rejects.toMatchObject({ code: 'reward.not-found' });
    await expect(requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k2' })).rejects.toMatchObject({ code: 'reward.not-found' });
    expect(await approveExchangeUseCase(deps, { actor: dad, exchangeRequestId: request.id })).toMatchObject({ status: 'approved' });
  });

  it('só Responsável da Família vê, edita e remove, e nada atravessa famílias', async () => {
    const deps = await anaDay([]);
    const reward = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });

    await expect(listRewardsUseCase(deps, { actor: ana })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(editRewardUseCase(deps, { actor: ana, rewardId: reward.id, changes: { seeds: 1 } })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(archiveRewardUseCase(deps, { actor: ana, rewardId: reward.id })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(getRewardUseCase(deps, { actor: stranger, rewardId: reward.id })).rejects.toMatchObject({ code: 'reward.not-found' });
    await expect(editRewardUseCase(deps, { actor: stranger, rewardId: reward.id, changes: { seeds: 1 } })).rejects.toMatchObject({ code: 'reward.not-found' });
    await expect(archiveRewardUseCase(deps, { actor: stranger, rewardId: reward.id })).rejects.toMatchObject({ code: 'reward.not-found' });
    expect(deps.rewards.rewards[0]).toMatchObject({ seeds: 8, archivedAt: null });
  });
});
