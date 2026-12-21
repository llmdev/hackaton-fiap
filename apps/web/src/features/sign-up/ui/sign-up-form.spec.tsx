import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { FormState } from '@/shared';
import { SignUpForm } from './sign-up-form.tsx';

vi.mock('../api/sign-up-action.ts', () => ({ signUpAction: vi.fn() }));

describe('SignUpForm', () => {
  it('sem convite, o código é opcional e vem vazio', () => {
    render(<SignUpForm action={vi.fn()} />);
    expect(screen.getByLabelText('Código de convite (opcional)')).toHaveValue('');
    expect(screen.getByText('Pelo menos 8 caracteres.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('com convite do link, avisa para qual família a conta vai e preenche o código', () => {
    render(<SignUpForm action={vi.fn()} invite={{ code: 'CASA23', familyName: 'Família Silva' }} />);
    expect(screen.getByText('Convite da Família Silva')).toBeInTheDocument();
    expect(screen.getByLabelText('Código de convite (opcional)')).toHaveValue('CASA23');
  });

  it('mostra o erro do convite no próprio campo, sem apagar o que foi digitado', async () => {
    const action = vi.fn(
      async (): Promise<FormState<'name' | 'email' | 'password' | 'inviteCode'>> => ({
        status: 'error',
        fieldErrors: { inviteCode: 'Este convite expirou. Peça um novo.' },
        values: { name: 'Bruno', email: 'bruno@exemplo.com', inviteCode: 'CASA23' },
      }),
    );
    render(<SignUpForm action={action} />);
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText('Este convite expirou. Peça um novo.')).toBeInTheDocument();
    expect(screen.getByLabelText('Seu nome')).toHaveValue('Bruno');
    expect(screen.getByLabelText('Código de convite (opcional)')).toHaveAttribute('aria-invalid', 'true');
  });
});
