import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { createGift } from '../../../domain/seeds/entities/seed-entry.ts';
import { adjustSeedsUseCase } from './adjust-seeds.ts';

async function anaWithBalance(balance: number) {
  const deps = await anaDay([]);
  await deps.seeds.add(createGift({ id: 'g0', familyId: 'f1', childId: 'ana', seeds: balance, by: 'dad', at: deps.clock.now() }));
  return deps;
}

describe('Ajuste de sementes', () => {
  it('registra crédito ou débito com motivo, autor e data', async () => {
    const deps = await anaWithBalance(5);

    const debit = await adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'debit', seeds: 3, reason: 'Marcou duas vezes' });
    await adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'credit', seeds: 1, reason: 'Faltou contar a cama' });

    expect(debit).toMatchObject({ kind: 'adjustment', direction: 'debit', seeds: 3, reason: 'Marcou duas vezes', by: 'mom', at: deps.clock.now() });
    expect(deps.seeds.balanceOf('ana')).toBe(3);
  });

  it('CA-001-17: um Ajuste de débito maior que o saldo é rejeitado e o saldo não muda', async () => {
    const deps = await anaWithBalance(5);

    await expect(
      adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'debit', seeds: 6, reason: 'Marcou duas vezes' }),
    ).rejects.toMatchObject({ code: 'seeds.adjustment-exceeds-balance' });
    expect(deps.seeds.balanceOf('ana')).toBe(5);
  });

  it('CA-001-18: um Ajuste sem motivo é rejeitado', async () => {
    const deps = await anaWithBalance(5);

    await expect(adjustSeedsUseCase(deps, { actor: mom, childId: 'ana', direction: 'credit', seeds: 2, reason: ' ' })).rejects.toMatchObject({
      code: 'seeds.adjustment-reason-required',
    });
    expect(deps.seeds.entries).toHaveLength(1);
  });

  it('só um Responsável da família da criança ajusta', async () => {
    const deps = await anaWithBalance(5);
    const command = { childId: 'ana', direction: 'credit', seeds: 1, reason: 'Engano' } as const;

    await expect(adjustSeedsUseCase(deps, { ...command, actor: ana })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    const otherGuardian = { role: 'responsavel', id: 'zeca', familyId: 'f2' } as const;
    await expect(adjustSeedsUseCase(deps, { ...command, actor: otherGuardian })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });
});
