import { createInviteUseCase } from './create-invite.ts';
import { childActor, familyWithInvite, guardianActor } from '../../../adapters/in-memory/family-scenario.ts';

describe('criar Convite', () => {
  it('gera o código e grava no histórico', async () => {
    const { deps, anaActor, invite } = await familyWithInvite();
    expect(invite).toMatchObject({ code: 'ABC234', createdBy: 'ana', usedAt: null });
    expect(await deps.invites.findByCode('ABC234')).toEqual(invite);
    const second = await createInviteUseCase(deps, anaActor);
    expect(second.code).toBe('DEF567');
  });

  it('só Responsável da própria Família cria Convite', async () => {
    const { deps, family } = await familyWithInvite();
    await expect(createInviteUseCase(deps, childActor(family.id))).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    await expect(createInviteUseCase(deps, guardianActor('ana', 'outra-familia'))).rejects.toMatchObject({
      code: 'family.not-found',
    });
  });
});
