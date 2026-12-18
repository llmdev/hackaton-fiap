import { acceptInviteUseCase } from './accept-invite.ts';
import { createFamilyUseCase } from './create-family.ts';
import { bruno, carla, familyWithInvite } from '../../../adapters/in-memory/family-scenario.ts';

describe('aceitar Convite', () => {
  it('CA-002-02: recusa o segundo uso do mesmo Convite', async () => {
    const { deps, invite } = await familyWithInvite();
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    await expect(acceptInviteUseCase(deps, { person: carla, code: invite.code })).rejects.toMatchObject({
      code: 'invite.already-used',
    });
  });

  it('CA-002-03: recusa Convite criado há 8 dias por expiração', async () => {
    const { deps, invite } = await familyWithInvite();
    deps.clock.advanceDays(8);
    await expect(acceptInviteUseCase(deps, { person: bruno, code: invite.code })).rejects.toMatchObject({
      code: 'invite.expired',
    });
    expect(await deps.families.findByGuardianId('bruno')).toBeNull();
  });

  it('aceita o código digitado em minúsculas e com espaços', async () => {
    const { deps, invite } = await familyWithInvite();
    const family = await acceptInviteUseCase(deps, { person: bruno, code: ` ${invite.code.toLowerCase()} ` });
    expect(family.guardians.map((guardian) => guardian.id)).toEqual(['ana', 'bruno']);
  });

  it('recusa código inexistente ou mal formado', async () => {
    const { deps } = await familyWithInvite();
    await expect(acceptInviteUseCase(deps, { person: bruno, code: 'ZZZ999' })).rejects.toMatchObject({
      code: 'invite.not-found',
    });
    await expect(acceptInviteUseCase(deps, { person: bruno, code: '12' })).rejects.toMatchObject({
      code: 'invite.not-found',
    });
  });

  it('recusa quem já tem Família', async () => {
    const { deps, invite } = await familyWithInvite();
    await createFamilyUseCase(deps, { person: bruno, name: 'Família do Bruno' });
    await expect(acceptInviteUseCase(deps, { person: bruno, code: invite.code })).rejects.toMatchObject({
      code: 'family.already-member',
    });
  });
});
