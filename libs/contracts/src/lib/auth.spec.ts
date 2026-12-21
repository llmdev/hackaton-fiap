import { requestPasswordResetSchema, resetPasswordSchema, signInSchema, signUpSchema } from './auth.ts';

describe('signUpSchema', () => {
  it('normaliza e-mail e código de convite', () => {
    const parsed = signUpSchema.parse({ name: ' Ana ', email: ' Ana@Exemplo.COM ', password: '12345678', inviteCode: ' abc234 ' });
    expect(parsed).toEqual({ name: 'Ana', email: 'ana@exemplo.com', password: '12345678', inviteCode: 'ABC234' });
  });

  it('código vazio vira ausente', () => {
    expect(signUpSchema.parse({ name: 'Ana', email: 'ana@exemplo.com', password: '12345678', inviteCode: '' }).inviteCode).toBeUndefined();
  });

  it('recusa senha curta e nome vazio com mensagem para a pessoa', () => {
    const parsed = signUpSchema.safeParse({ name: '  ', email: 'ana@exemplo.com', password: '123' });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues.map((issue) => issue.message)).toEqual([
      'Digite o seu nome.',
      'A senha precisa de pelo menos 8 caracteres.',
    ]);
  });
});

describe('outros formulários de conta', () => {
  it('entrar exige e-mail válido e senha', () => {
    expect(signInSchema.safeParse({ email: 'ana', password: '' }).success).toBe(false);
    expect(signInSchema.safeParse({ email: 'ana@exemplo.com', password: 'x' }).success).toBe(true);
  });

  it('recuperar e trocar a senha', () => {
    expect(requestPasswordResetSchema.safeParse({ email: 'ana@exemplo.com' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ token: '', password: '12345678' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ token: 'tok', password: '12345678' }).success).toBe(true);
  });
});
