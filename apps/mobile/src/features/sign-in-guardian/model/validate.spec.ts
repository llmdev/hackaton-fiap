import { describe, expect, it } from 'vitest';
import { validateSignIn } from './validate.ts';

describe('validação do login do Responsável', () => {
  it('normaliza o e-mail e aceita a senha', () => {
    expect(validateSignIn({ email: ' Ana@Exemplo.com ', password: 'segredo1' })).toEqual({ ok: true, email: 'ana@exemplo.com', password: 'segredo1' });
  });

  it('diz o que falta em cada campo', () => {
    expect(validateSignIn({ email: 'ana', password: '' })).toEqual({
      ok: false,
      errors: { email: 'Digite um e-mail válido, como nome@exemplo.com.', password: 'Digite a sua senha.' },
    });
  });
});
