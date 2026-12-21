import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { CreateFamilyPage } from './create-family-page.tsx';

vi.mock('@/features/create-family', () => ({ CreateFamilyForm: () => <form aria-label="Criar família" /> }));
vi.mock('@/features/accept-invite', () => ({
  AcceptInviteForm: ({ defaultCode }: { defaultCode?: string }) => <form aria-label={`Aceitar convite ${defaultCode ?? ''}`.trim()} />,
}));
vi.mock('@/features/sign-out', () => ({ SignOutButton: () => <button type="button">Sair</button> }));

describe('CreateFamilyPage', () => {
  it('no primeiro acesso, cumprimenta pelo primeiro nome e oferece criar ou entrar por convite', () => {
    render(<CreateFamilyPage personName="Ana Maria Silva" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Olá, Ana! Falta a família.');
    const forms = screen.getAllByRole('form').map((form) => form.getAttribute('aria-label'));
    expect(forms).toEqual(['Criar família', 'Aceitar convite']);
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });

  it('vindo do link do convite, o aceite vem primeiro e com o código', () => {
    render(<CreateFamilyPage personName="Bruno" inviteCode="CASA23" />);
    const forms = screen.getAllByRole('form').map((form) => form.getAttribute('aria-label'));
    expect(forms).toEqual(['Aceitar convite CASA23', 'Criar família']);
  });
});
