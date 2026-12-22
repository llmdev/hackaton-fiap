import { assertDeletionConfirmed, createChild, setChildPhoto, updateChildProfile, type ChildAvatarTone } from './child.ts';

const now = new Date('2027-01-10T12:00:00.000Z');

function child() {
  return createChild({
    id: 'lia',
    familyId: 'silva',
    nickname: '  Lia   Bia ',
    birthYear: 2018,
    avatarTone: 'tarde',
    currentYear: 2027,
    now,
  });
}

describe('Criança', () => {
  it('guarda só apelido, ano de nascimento e avatar, sem foto no início', () => {
    expect(child()).toEqual({
      id: 'lia',
      familyId: 'silva',
      nickname: 'Lia Bia',
      birthYear: 2018,
      avatarTone: 'tarde',
      photoKey: null,
      createdAt: now,
    });
  });

  it('exige apelido de até 30 caracteres', () => {
    expect(() => updateChildProfile(child(), { nickname: '   ', birthYear: 2018, avatarTone: 'tarde' }, 2027)).toThrow(
      expect.objectContaining({ code: 'child.nickname-required' }),
    );
    expect(() => updateChildProfile(child(), { nickname: 'a'.repeat(31), birthYear: 2018, avatarTone: 'tarde' }, 2027)).toThrow(
      expect.objectContaining({ code: 'child.nickname-too-long' }),
    );
  });

  it('aceita ano de nascimento de até 17 anos atrás até o ano corrente', () => {
    const profile = (birthYear: number) => ({ nickname: 'Lia', birthYear, avatarTone: 'tarde' as const });
    expect(updateChildProfile(child(), profile(2010), 2027).birthYear).toBe(2010);
    expect(updateChildProfile(child(), profile(2027), 2027).birthYear).toBe(2027);
    for (const year of [2009, 2028, 2018.5]) {
      expect(() => updateChildProfile(child(), profile(year), 2027)).toThrow(expect.objectContaining({ code: 'child.birth-year-invalid' }));
    }
  });

  it('recusa tom de avatar fora do design system', () => {
    expect(() =>
      updateChildProfile(child(), { nickname: 'Lia', birthYear: 2018, avatarTone: 'roxo' as ChildAvatarTone }, 2027),
    ).toThrow(expect.objectContaining({ code: 'child.avatar-tone-invalid' }));
  });

  it('troca e remove a foto', () => {
    const withPhoto = setChildPhoto(child(), 'families/silva/children/lia/1');
    expect(withPhoto.photoKey).toBe('families/silva/children/lia/1');
    expect(setChildPhoto(withPhoto, null).photoKey).toBeNull();
  });

  it('só confirma a exclusão com o apelido digitado, sem contar maiúsculas e espaços', () => {
    expect(() => assertDeletionConfirmed(child(), ' lia  bia ')).not.toThrow();
    expect(() => assertDeletionConfirmed(child(), 'Lia')).toThrow(expect.objectContaining({ code: 'child.delete-not-confirmed' }));
  });
});
