import { createReward } from './reward.ts';

describe('Recompensa', () => {
  it('guarda nome sem espaços nas pontas e custo em sementes', () => {
    expect(createReward({ id: 'r1', familyId: 'f1', name: '  Sorvete ', seeds: 8 })).toEqual({ id: 'r1', familyId: 'f1', name: 'Sorvete', seeds: 8 });
  });

  it('recusa nome vazio e custo que não é inteiro positivo', () => {
    expect(() => createReward({ id: 'r1', familyId: 'f1', name: ' ', seeds: 8 })).toThrow(expect.objectContaining({ code: 'reward.name-required' }));
    for (const seeds of [0, -1, 2.5]) {
      expect(() => createReward({ id: 'r1', familyId: 'f1', name: 'Sorvete', seeds })).toThrow(expect.objectContaining({ code: 'reward.cost-invalid' }));
    }
  });
});
