import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { FormState } from '@/shared';
import type { DeleteChildField } from '../api/delete-child-action.ts';
import { DeleteChildSection } from './delete-child-section.tsx';

vi.mock('../api/delete-child-action.ts', () => ({ deleteChildAction: vi.fn() }));

describe('DeleteChildSection', () => {
  it('CA-002-09: só libera a exclusão definitiva depois de digitar o apelido', async () => {
    const action = vi.fn(async (): Promise<FormState<DeleteChildField>> => ({ status: 'idle' }));
    render(<DeleteChildSection nickname="Lia" action={action} />);
    expect(screen.getByText(/Apaga para sempre o cadastro, as tarefas, as sementes, o histórico e as fotos de Lia/)).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Excluir Lia para sempre' });
    expect(button).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Para confirmar, digite Lia'), 'li');
    expect(button).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Para confirmar, digite Lia'), 'a ');
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(action).toHaveBeenCalledOnce();
  });

  it('mostra no campo a recusa do servidor', async () => {
    const action = vi.fn(
      async (): Promise<FormState<DeleteChildField>> => ({ status: 'error', fieldErrors: { confirmation: 'O apelido não confere.' }, values: { confirmation: 'lia' } }),
    );
    render(<DeleteChildSection nickname="Lia" action={action} />);
    await userEvent.type(screen.getByLabelText('Para confirmar, digite Lia'), 'LIA');
    await userEvent.click(screen.getByRole('button', { name: 'Excluir Lia para sempre' }));
    expect(await screen.findByText('O apelido não confere.')).toBeInTheDocument();
  });
});
