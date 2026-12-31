import { archiveReward, createReward, editReward, isActiveReward } from './reward.ts';

const sorvete = () => createReward({ id: 'r1', familyId: 'f1', name: 'Sorvete', seeds: 8 });

describe('Recompensa', () => {
  it('guarda nome sem espaços nas pontas e custo em sementes, e começa ativa', () => {
    expect(createReward({ id: 'r1', familyId: 'f1', name: '  Sorvete ', seeds: 8 })).toEqual({
      id: 'r1',
      familyId: 'f1',
      name: 'Sorvete',
      seeds: 8,
      archivedAt: null,
    });
  });

  it('recusa nome vazio e custo que não é inteiro positivo', () => {
    expect(() => createReward({ id: 'r1', familyId: 'f1', name: ' ', seeds: 8 })).toThrow(expect.objectContaining({ code: 'reward.name-required' }));
    for (const seeds of [0, -1, 2.5]) {
      expect(() => createReward({ id: 'r1', familyId: 'f1', name: 'Sorvete', seeds })).toThrow(expect.objectContaining({ code: 'reward.cost-invalid' }));
    }
  });

  it('edita nome e custo com as mesmas regras do cadastro', () => {
    expect(editReward(sorvete(), { name: ' Picolé ' })).toMatchObject({ name: 'Picolé', seeds: 8 });
    expect(editReward(sorvete(), { seeds: 12 })).toMatchObject({ name: 'Sorvete', seeds: 12 });
    expect(() => editReward(sorvete(), { name: '' })).toThrow(expect.objectContaining({ code: 'reward.name-required' }));
    expect(() => editReward(sorvete(), { seeds: 0 })).toThrow(expect.objectContaining({ code: 'reward.cost-invalid' }));
  });

  it('arquivar tira da loja uma vez só, e a arquivada não se edita', () => {
    const at = new Date('2026-12-31T12:00:00Z');
    const archived = archiveReward(sorvete(), at);

    expect(isActiveReward(archived)).toBe(false);
    expect(archiveReward(archived, new Date('2027-01-01T12:00:00Z'))).toBe(archived);
    expect(() => editReward(archived, { seeds: 3 })).toThrow(expect.objectContaining({ code: 'reward.not-found' }));
  });
});
