import { acceptInviteUseCase } from './accept-invite.ts';
import { findGuardianMembershipUseCase } from './find-guardian-membership.ts';
import { bruno, carla, familyWithInvite } from '../../../adapters/in-memory/family-scenario.ts';

describe('converter a pessoa autenticada em Actor', () => {
  it('Responsável vira Actor da própria Família', async () => {
    const { deps, family } = await familyWithInvite();
    const membership = await findGuardianMembershipUseCase(deps, 'ana');
    expect(membership?.actor).toEqual({ role: 'responsavel', id: 'ana', familyId: family.id });
    expect(membership?.guardian.name).toBe('Ana');
    expect(membership?.family.name).toBe('Família Silva');
  });

  it('quem aceitou Convite vira Actor da mesma Família', async () => {
    const { deps, family, invite } = await familyWithInvite();
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    expect((await findGuardianMembershipUseCase(deps, 'bruno'))?.actor).toEqual({ role: 'responsavel', id: 'bruno', familyId: family.id });
  });

  it('pessoa sem Família não vira Actor', async () => {
    const { deps } = await familyWithInvite();
    expect(await findGuardianMembershipUseCase(deps, carla.userId)).toBeNull();
  });
});
