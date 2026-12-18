import { childActor, familyWithInvite } from '../../../adapters/in-memory/family-scenario.ts';
import { removeGuardianUseCase } from './remove-guardian.ts';

describe('remover Responsável', () => {
  it('CA-002-05: o único Responsável não consegue se remover', async () => {
    const { deps, anaActor } = await familyWithInvite();
    await expect(removeGuardianUseCase(deps, anaActor, 'ana')).rejects.toMatchObject({ code: 'family.last-guardian' });
  });

  it('recusa sessão de Criança', async () => {
    const { deps, family } = await familyWithInvite();
    await expect(removeGuardianUseCase(deps, childActor(family.id), 'ana')).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
  });
});
