import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { createRewardUseCase } from '../../rewards/use-cases/create-reward.ts';
import { requestExchangeUseCase } from '../../rewards/use-cases/request-exchange.ts';
import { adjustSeedsUseCase } from './adjust-seeds.ts';
import { giveGiftUseCase } from './give-gift.ts';
import { listSeedHistoryUseCase } from './seed-history.ts';

describe('Extrato de sementes', () => {
  it('CA-001-28: mostra o Brinde e o Ajuste com autor e data, do mais recente para o mais antigo, com saldo e reservas', async () => {
    const deps = await anaDay([]);
    const gift = await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 5, reason: '3 blocos de foco' });
    deps.clock.advanceMinutes(10);
    const adjustment = await adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'credit', seeds: 5, reason: 'Faltou contar a cama' });
    const reward = await createRewardUseCase(deps, { actor: mom, name: 'Sorvete', seeds: 8 });
    await requestExchangeUseCase(deps, { actor: ana, rewardId: reward.id, requestKey: 'k1' });

    const history = await listSeedHistoryUseCase(deps, { actor: mom, childId: 'ana' });

    expect(history).toMatchObject({ childId: 'ana', seedBalance: 10, reservedSeeds: 8, availableSeeds: 2 });
    expect(history.entries).toEqual([adjustment, gift]);
    expect(history.entries[1]).toMatchObject({ by: 'mom', seeds: 5 });
  });

  it('CA-001-17: o Ajuste de débito recusado não aparece no extrato e o saldo não muda', async () => {
    const deps = await anaDay([]);
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 5 });

    await expect(adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'debit', seeds: 6, reason: 'Engano' })).rejects.toMatchObject({
      code: 'seeds.adjustment-exceeds-balance',
    });

    const history = await listSeedHistoryUseCase(deps, { actor: mom, childId: 'ana' });
    expect(history.entries).toHaveLength(1);
    expect(history.seedBalance).toBe(5);
  });

  it('a própria criança ou um Responsável da Família vê; outra criança ou outra Família, não', async () => {
    const deps = await anaDay([]);
    const zeca: Actor = { role: 'crianca', id: 'zeca', familyId: 'f1' };
    const stranger: Actor = { role: 'responsavel', id: 'x', familyId: 'f2' };

    expect(await listSeedHistoryUseCase(deps, { actor: ana, childId: 'ana' })).toMatchObject({ seedBalance: 0, entries: [] });
    await expect(listSeedHistoryUseCase(deps, { actor: zeca, childId: 'ana' })).rejects.toMatchObject({ code: 'access.other-child' });
    await expect(listSeedHistoryUseCase(deps, { actor: stranger, childId: 'ana' })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });
});
