import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { acknowledgeGiftsUseCase, listGiftNoticesUseCase } from './gift-notices.ts';
import { giveGiftUseCase } from './give-gift.ts';

describe('Brinde', () => {
  it('CA-001-28: um Brinde de 5 sementes aumenta o saldo em 5, com autor e data, e a criança vê o aviso', async () => {
    const deps = await anaDay([]);

    const gift = await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 5, reason: '3 blocos de foco' });

    expect(deps.seeds.balanceOf('ana')).toBe(5);
    expect(gift).toMatchObject({ kind: 'gift', seeds: 5, by: 'mom', at: deps.clock.now(), reason: '3 blocos de foco' });
    expect(await listGiftNoticesUseCase(deps, { actor: ana })).toEqual([gift]);
  });

  it('CA-001-29: um Brinde de 0 ou de 11 sementes é rejeitado', async () => {
    const deps = await anaDay([]);

    for (const seeds of [0, 11]) {
      await expect(giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds })).rejects.toMatchObject({ code: 'seeds.gift-out-of-range' });
    }
    expect(deps.seeds.balanceOf('ana')).toBe(0);
  });

  it('depois que a criança vê o aviso, ele some, e o saldo continua', async () => {
    const deps = await anaDay([]);
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 2 });
    await giveGiftUseCase(deps, { actor: mom, childId: 'ana', seeds: 3 });

    await acknowledgeGiftsUseCase(deps, { actor: ana });

    expect(await listGiftNoticesUseCase(deps, { actor: ana })).toEqual([]);
    expect(deps.seeds.balanceOf('ana')).toBe(5);
  });

  it('só Responsável da família dá Brinde, e só a criança vê e fecha os avisos', async () => {
    const deps = await anaDay([]);

    await expect(giveGiftUseCase(deps, { actor: ana, childId: 'ana', seeds: 2 })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(giveGiftUseCase(deps, { actor: mom, childId: 'caio', seeds: 2 })).rejects.toMatchObject({ code: 'child.not-in-family' });
    await expect(listGiftNoticesUseCase(deps, { actor: mom })).rejects.toMatchObject({ code: 'access.child-only' });
    await expect(acknowledgeGiftsUseCase(deps, { actor: mom })).rejects.toMatchObject({ code: 'access.child-only' });
  });
});
