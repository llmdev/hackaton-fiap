import { toChildView } from './child-view.ts';

const child = { id: 'lia', familyId: 'silva', nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde' as const, createdAt: new Date() };

describe('ChildView', () => {
  it('troca a chave da foto pelo endereço da API, com a versão da foto', () => {
    expect(toChildView({ ...child, photoKey: 'families/silva/children/lia/abc' }).photoUrl).toBe('/api/criancas/lia/foto?v=abc');
  });

  it('não tem foto quando a criança usa o avatar', () => {
    expect(toChildView({ ...child, photoKey: null })).toEqual({ id: 'lia', nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde', photoUrl: null });
  });
});
