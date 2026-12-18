import { acceptInviteUseCase } from './accept-invite.ts';
import { createFamilyUseCase } from './create-family.ts';
import { createInviteUseCase } from './create-invite.ts';
import { ana, bruno, familyWithInvite, guardianActor } from '../../../adapters/in-memory/family-scenario.ts';
import { listFamilyHistoryUseCase } from './list-family-history.ts';
import { removeGuardianUseCase } from './remove-guardian.ts';

describe('criar Família', () => {
  it('CA-002-01: quem cria é o único Responsável, sem nenhuma permissão a mais', async () => {
    const { deps, family, anaActor, invite } = await familyWithInvite();
    expect(family.guardians).toEqual([{ id: 'ana', name: 'Ana', joinedAt: deps.clock.now() }]);

    const joined = await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    const [founder, invited] = joined.guardians;
    expect(Object.keys(founder ?? {}).sort()).toEqual(Object.keys(invited ?? {}).sort());

    // O convidado faz o mesmo que a criadora: inclusive removê-la.
    const withoutAna = await removeGuardianUseCase(deps, guardianActor('bruno', family.id), 'ana');
    expect(withoutAna.guardians.map((guardian) => guardian.id)).toEqual(['bruno']);
    await expect(createInviteUseCase(deps, anaActor)).rejects.toMatchObject({ code: 'family.guardian-not-found' });
  });

  it('recusa quem já é Responsável de uma Família', async () => {
    const { deps } = await familyWithInvite();
    await expect(createFamilyUseCase(deps, { person: ana, name: 'Outra' })).rejects.toMatchObject({
      code: 'family.already-member',
    });
  });

  it('registra a criação no histórico', async () => {
    const { deps, anaActor } = await familyWithInvite();
    const [created] = await listFamilyHistoryUseCase(deps, anaActor);
    expect(created).toMatchObject({ action: 'family.created', actor: { id: 'ana', name: 'Ana' } });
  });
});
