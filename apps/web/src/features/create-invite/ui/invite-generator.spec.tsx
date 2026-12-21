import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { CreateInviteState } from '../api/create-invite-action.ts';
import { InviteGenerator } from './invite-generator.tsx';

vi.mock('../api/create-invite-action.ts', () => ({ createInviteAction: vi.fn() }));

const invite = { code: 'ABC234', url: 'http://localhost:3000/convite/ABC234', expiresAt: '2027-01-08T12:00:00.000Z' };

describe('InviteGenerator', () => {
  it('gera o convite e mostra o código em blocos, a validade e o link', async () => {
    const action = vi.fn(async (): Promise<CreateInviteState> => ({ status: 'success', invite }));
    render(<InviteGenerator action={action} />);
    await userEvent.click(screen.getByRole('button', { name: 'Gerar convite' }));

    expect(await screen.findByLabelText('Código A B C 2 3 4')).toBeInTheDocument();
    expect(screen.getByText('Vale até 8 de janeiro e entra uma pessoa só.')).toBeInTheDocument();
    expect(screen.getByText(invite.url)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerar outro convite' })).toBeInTheDocument();
  });

  it('copia o código e o link e avisa o que foi copiado', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    render(<InviteGenerator action={vi.fn(async (): Promise<CreateInviteState> => ({ status: 'success', invite }))} />);
    await user.click(screen.getByRole('button', { name: 'Gerar convite' }));

    await user.click(await screen.findByRole('button', { name: 'Copiar código' }));
    expect(writeText).toHaveBeenLastCalledWith('ABC234');
    expect(screen.getByRole('status')).toHaveTextContent('Código copiado.');

    await user.click(screen.getByRole('button', { name: 'Copiar link' }));
    expect(writeText).toHaveBeenLastCalledWith(invite.url);
    expect(screen.getByRole('status')).toHaveTextContent('Link copiado.');
  });

  it('mostra o erro na voz do design system', async () => {
    render(<InviteGenerator action={vi.fn(async (): Promise<CreateInviteState> => ({ status: 'error', message: 'Família não encontrada.' }))} />);
    await userEvent.click(screen.getByRole('button', { name: 'Gerar convite' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Família não encontrada.');
  });
});
