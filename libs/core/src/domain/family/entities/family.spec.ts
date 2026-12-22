import { DomainError } from '../../shared/domain-error.ts';
import { addGuardian, createFamily, findGuardian, hasGuardian, removeGuardian, renameFamily, setFamilyPhoto } from './family.ts';

const now = new Date('2027-01-10T12:00:00.000Z');
const later = new Date('2027-01-11T12:00:00.000Z');

function family() {
  return createFamily({ id: 'family-1', name: '  Família Silva ', founder: { id: 'ana', name: 'Ana' }, now });
}

describe('Família', () => {
  it('CA-002-01: quem cria é o único Responsável e tem o mesmo formato de qualquer outro', () => {
    const created = family();
    expect(created.name).toBe('Família Silva');
    expect(created.photoKey).toBeNull();
    expect(created.guardians).toEqual([{ id: 'ana', name: 'Ana', joinedAt: now }]);

    const withBruno = addGuardian(created, { id: 'bruno', name: 'Bruno' }, later);
    const [founder, invited] = withBruno.guardians;
    expect(Object.keys(founder ?? {}).sort()).toEqual(Object.keys(invited ?? {}).sort());
  });

  it('exige nome da Família e do Responsável', () => {
    expect(() => createFamily({ id: 'f', name: '  ', founder: { id: 'ana', name: 'Ana' }, now })).toThrow(
      expect.objectContaining({ code: 'family.name-required' }),
    );
    expect(() => createFamily({ id: 'f', name: 'Casa', founder: { id: 'ana', name: ' ' }, now })).toThrow(
      expect.objectContaining({ code: 'family.guardian-name-required' }),
    );
  });

  it('guarda a foto quando informada', () => {
    const created = createFamily({ id: 'f', name: 'Casa', photoKey: 'families/f/photo/1', founder: { id: 'a', name: 'A' }, now });
    expect(created.photoKey).toBe('families/f/photo/1');
  });

  it('não adiciona o mesmo Responsável duas vezes', () => {
    expect(() => addGuardian(family(), { id: 'ana', name: 'Ana' }, later)).toThrow(
      expect.objectContaining({ code: 'family.already-member' }),
    );
  });

  it('CA-002-05: recusa remover o último Responsável', () => {
    expect(() => removeGuardian(family(), 'ana')).toThrow(expect.objectContaining({ code: 'family.last-guardian' }));
  });

  it('remove um Responsável quando há outro', () => {
    const withBruno = addGuardian(family(), { id: 'bruno', name: 'Bruno' }, later);
    const result = removeGuardian(withBruno, 'ana');
    expect(result.guardians.map((guardian) => guardian.id)).toEqual(['bruno']);
    expect(hasGuardian(result, 'ana')).toBe(false);
  });

  it('recusa remover ou buscar quem não é da Família', () => {
    expect(() => removeGuardian(family(), 'zeca')).toThrow(DomainError);
    expect(() => findGuardian(family(), 'zeca')).toThrow(expect.objectContaining({ code: 'family.guardian-not-found' }));
    expect(findGuardian(family(), 'ana').name).toBe('Ana');
  });

  it('renomeia com as mesmas regras da criação, sem mexer no resto', () => {
    const renamed = renameFamily(family(), '  Casa   da Vó  ');
    expect(renamed).toEqual({ ...family(), name: 'Casa da Vó' });
    expect(() => renameFamily(family(), '   ')).toThrow(expect.objectContaining({ code: 'family.name-required' }));
    expect(() => renameFamily(family(), 'x'.repeat(61))).toThrow(expect.objectContaining({ code: 'family.name-too-long' }));
    expect(renameFamily(family(), 'x'.repeat(60)).name).toHaveLength(60);
  });

  it('troca e tira a foto', () => {
    const withPhoto = setFamilyPhoto(family(), 'families/family-1/photo/p1');
    expect(withPhoto.photoKey).toBe('families/family-1/photo/p1');
    expect(setFamilyPhoto(withPhoto, null)).toEqual(family());
  });
});
