import { childFormSchema, childSchema, deleteChildSchema } from './child.ts';

describe('schemas de Criança', () => {
  it('formulário aceita apelido, ano (vindo como texto do form) e tom do avatar', () => {
    expect(childFormSchema.parse({ nickname: ' Lia ', birthYear: '2018', avatarTone: 'tarde' })).toEqual({
      nickname: 'Lia',
      birthYear: 2018,
      avatarTone: 'tarde',
    });
  });

  it('recusa apelido vazio ou longo, ano que não é número e tom fora do design system', () => {
    expect(childFormSchema.safeParse({ nickname: ' ', birthYear: '2018', avatarTone: 'tarde' }).success).toBe(false);
    expect(childFormSchema.safeParse({ nickname: 'a'.repeat(31), birthYear: '2018', avatarTone: 'tarde' }).success).toBe(false);
    expect(childFormSchema.safeParse({ nickname: 'Lia', birthYear: 'abc', avatarTone: 'tarde' }).success).toBe(false);
    expect(childFormSchema.safeParse({ nickname: 'Lia', birthYear: '2018', avatarTone: 'roxo' }).success).toBe(false);
  });

  it('a Criança da API não expõe a chave da foto', () => {
    const dto = childSchema.parse({ id: 'c1', nickname: 'Lia', birthYear: 2018, avatarTone: 'noite', hasPhoto: true, photoKey: 'x' });
    expect(dto).not.toHaveProperty('photoKey');
  });

  it('exclusão exige digitar o apelido', () => {
    expect(deleteChildSchema.safeParse({ confirmation: '  ' }).success).toBe(false);
    expect(deleteChildSchema.parse({ confirmation: ' Lia ' })).toEqual({ confirmation: 'Lia' });
  });
});
