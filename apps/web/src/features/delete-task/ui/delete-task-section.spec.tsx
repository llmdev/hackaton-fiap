import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { FormState } from '@/shared';
import { DeleteTaskSection } from './delete-task-section.tsx';

describe('DeleteTaskSection', () => {
  it('pede um segundo clique antes de excluir e deixa voltar atrás', async () => {
    const action = vi.fn(async (): Promise<FormState> => ({ status: 'idle' }));
    render(<DeleteTaskSection title="Ler um livro" action={action} />);
    expect(
      screen.getByText(/sai do dia da criança a partir de amanhã/),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Excluir tarefa' }),
    );
    expect(
      screen.getByRole('button', { name: 'Sim, excluir a tarefa' }),
    ).toHaveAttribute('type', 'submit');
    await userEvent.click(
      screen.getByRole('button', { name: 'Manter a tarefa' }),
    );
    expect(
      screen.queryByRole('button', { name: 'Sim, excluir a tarefa' }),
    ).toBeNull();

    await userEvent.click(
      screen.getByRole('button', { name: 'Excluir tarefa' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Sim, excluir a tarefa' }),
    );
    expect(action).toHaveBeenCalledTimes(1);
  });
});
