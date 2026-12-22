import { removeGuardianSchema, updateFamilySchema } from './family.ts';

describe('schemas da gestão da Família', () => {
  it('edição aceita o nome e o pedido de tirar a foto, vindos do formulário', () => {
    expect(updateFamilySchema.parse({ name: ' Casa da Vó ', removePhoto: 'on' })).toEqual({ name: 'Casa da Vó', removePhoto: true });
    expect(updateFamilySchema.parse({ name: 'Casa' })).toEqual({ name: 'Casa', removePhoto: false });
    expect(updateFamilySchema.parse({ name: 'Casa', removePhoto: '' })).toEqual({ name: 'Casa', removePhoto: false });
  });

  it('edição recusa nome vazio ou com mais de 60 caracteres', () => {
    expect(updateFamilySchema.safeParse({ name: '  ' }).success).toBe(false);
    expect(updateFamilySchema.safeParse({ name: 'x'.repeat(61) }).success).toBe(false);
  });

  it('remover Responsável exige o id de quem sai', () => {
    expect(removeGuardianSchema.safeParse({ guardianId: ' ' }).success).toBe(false);
    expect(removeGuardianSchema.parse({ guardianId: ' bruno ' })).toEqual({ guardianId: 'bruno' });
  });
});
