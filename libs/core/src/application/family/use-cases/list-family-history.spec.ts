import { acceptInviteUseCase } from './accept-invite.ts';
import { bruno, childActor, familyWithInvite, guardianActor } from '../../../adapters/in-memory/family-scenario.ts';
import { listFamilyHistoryUseCase } from './list-family-history.ts';
import { removeGuardianUseCase } from './remove-guardian.ts';

describe('histórico da Família', () => {
  it('CA-002-04: quem entrou por Convite vê as ações anteriores à entrada', async () => {
    const { deps, family, invite } = await familyWithInvite();
    deps.clock.advanceDays(1);
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });

    const history = await listFamilyHistoryUseCase(deps, guardianActor('bruno', family.id));
    expect(history.map((entry) => entry.action)).toEqual(['family.created', 'invite.created', 'guardian.joined']);
  });

  it('CA-002-06: ações de Responsável removido mantêm o nome dele', async () => {
    const { deps, family, invite } = await familyWithInvite();
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    deps.clock.advanceDays(1);
    await removeGuardianUseCase(deps, guardianActor('bruno', family.id), 'ana');

    const history = await listFamilyHistoryUseCase(deps, guardianActor('bruno', family.id));
    const byAna = history.filter((entry) => entry.actor.id === 'ana');
    expect(byAna.map((entry) => entry.action)).toEqual(['family.created', 'invite.created']);
    expect(byAna.every((entry) => entry.actor.name === 'Ana')).toBe(true);
    expect(history.at(-1)).toMatchObject({
      action: 'guardian.removed',
      actor: { id: 'bruno', name: 'Bruno' },
      subject: { id: 'ana', name: 'Ana' },
    });
  });

  it('recusa Criança; Actor de outra Família só enxerga a própria', async () => {
    const { deps, family } = await familyWithInvite();
    await expect(listFamilyHistoryUseCase(deps, childActor(family.id))).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    expect(await listFamilyHistoryUseCase(deps, guardianActor('zeca', 'outra-familia'))).toEqual([]);
  });
});
