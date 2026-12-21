import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { FormState } from '@/shared';
import { SignInForm } from './sign-in-form.tsx';

vi.mock('../api/sign-in-action.ts', () => ({ signInAction: vi.fn() }));

describe('SignInForm', () => {
  it('tem e-mail, senha, link de recuperar e botão de entrar', () => {
    render(<SignInForm action={vi.fn()} />);
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute('href', '/recuperar-senha');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('mostra o erro de credencial na senha e mantém o e-mail digitado', async () => {
    const action = vi.fn(
      async (): Promise<FormState<'email' | 'password'>> => ({
        status: 'error',
        fieldErrors: { password: 'E-mail ou senha não conferem. Confira e tente de novo.' },
        values: { email: 'ana@exemplo.com' },
      }),
    );
    render(<SignInForm action={action} />);
    await userEvent.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await userEvent.type(screen.getByLabelText('Senha'), 'errada');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('E-mail ou senha não conferem. Confira e tente de novo.')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com');
    expect(action).toHaveBeenCalledTimes(1);
  });
});
