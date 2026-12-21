import { acceptInviteUseCase } from './accept-invite.ts';
import { previewInviteUseCase } from './preview-invite.ts';
import { bruno, familyWithInvite } from '../../../adapters/in-memory/family-scenario.ts';

describe('conferir Convite antes de criar a conta', () => {
  it('mostra a Família e a validade, sem usar o Convite', async () => {
    const { deps, invite } = await familyWithInvite();
    const preview = await previewInviteUseCase(deps, ' abc234 ');
    expect(preview).toEqual({ code: 'ABC234', familyName: 'Família Silva', expiresAt: new Date('2027-01-08T12:00:00.000Z') });
    expect((await deps.invites.findByCode(invite.code))?.usedAt).toBeNull();
  });

  it('recusa código malformado ou inexistente', async () => {
    const { deps } = await familyWithInvite();
    await expect(previewInviteUseCase(deps, 'abc')).rejects.toMatchObject({ code: 'invite.not-found' });
    await expect(previewInviteUseCase(deps, 'ZZZ999')).rejects.toMatchObject({ code: 'invite.not-found' });
  });

  it('recusa Convite já usado', async () => {
    const { deps, invite } = await familyWithInvite();
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    await expect(previewInviteUseCase(deps, invite.code)).rejects.toMatchObject({ code: 'invite.already-used' });
  });

  it('recusa Convite expirado', async () => {
    const { deps, invite } = await familyWithInvite();
    deps.clock.advanceDays(7);
    await expect(previewInviteUseCase(deps, invite.code)).rejects.toMatchObject({ code: 'invite.expired' });
  });
});
