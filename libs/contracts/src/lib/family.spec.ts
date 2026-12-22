import { createFamilySchema, inviteSchema, meResponseSchema } from './family.ts';
import { problemSchema } from './problem.ts';

describe('schemas de Família', () => {
  it('nome da família é obrigatório', () => {
    expect(createFamilySchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(createFamilySchema.parse({ name: ' Família Silva ' })).toEqual({ name: 'Família Silva' });
  });

  it('convite tem código de 6 caracteres, link e validade', () => {
    const invite = { code: 'ABC234', url: 'http://localhost:3000/convite/ABC234', expiresAt: '2027-01-08T12:00:00.000Z' };
    expect(inviteSchema.safeParse(invite).success).toBe(true);
    expect(inviteSchema.safeParse({ ...invite, code: 'ABC' }).success).toBe(false);
  });

  it('/api/me aceita pessoa ainda sem família', () => {
    const me = { user: { id: 'u1', name: 'Ana', email: 'ana@exemplo.com' }, family: null };
    expect(meResponseSchema.safeParse(me).success).toBe(true);
    expect(meResponseSchema.safeParse({ ...me, family: { id: 'f1', name: 'Silva', role: 'responsavel' } }).success).toBe(true);
  });

  it('/api/me aceita a Criança sem e-mail e sempre com Família', () => {
    const child = { user: { id: 'lia', name: 'Lia', email: null }, family: { id: 'f1', name: 'Silva', role: 'crianca' } };
    expect(meResponseSchema.safeParse(child).success).toBe(true);
    expect(meResponseSchema.safeParse({ ...child, family: null }).success).toBe(false);
    expect(meResponseSchema.safeParse({ ...child, family: { ...child.family, role: 'responsavel' } }).success).toBe(false);
  });

  it('erro da API segue o problem+json', () => {
    expect(problemSchema.safeParse({ type: 'about:blank', title: 'Não autenticado', status: 401, detail: 'Entre de novo.', code: 'auth.unauthenticated' }).success).toBe(true);
  });
});
