import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { FormState } from '@/shared';
import { RemoveGuardianButton } from './remove-guardian-button.tsx';

describe('RemoveGuardianButton', () => {
  it('só remove depois da confirmação explícita, enviando o id de quem sai', async () => {
    const action = vi.fn(async (_previous: FormState, _formData: FormData): Promise<FormState> => ({ status: 'idle' }));
    render(<RemoveGuardianButton guardianId="bruno" guardianName="Bruno" action={action} />);

    await userEvent.click(screen.getByRole('button', { name: 'Remover Bruno' }));
    const confirm = screen.getByRole('group', { name: 'Remover Bruno da família?' });
    expect(confirm).toHaveFocus();
    expect(confirm).toHaveTextContent('continua no histórico');
    expect(action).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Remover Bruno' }));
    expect(action).toHaveBeenCalledTimes(1);
    expect(action.mock.calls[0]?.[1].get('guardianId')).toBe('bruno');
  });

  it('cancelar volta para o botão sem remover', async () => {
    const action = vi.fn(async (): Promise<FormState> => ({ status: 'idle' }));
    render(<RemoveGuardianButton guardianId="bruno" guardianName="Bruno" action={action} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Bruno' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getByRole('button', { name: 'Remover Bruno' })).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it('CA-002-05: mostra a recusa do servidor', async () => {
    const action = vi.fn(async (): Promise<FormState> => ({ status: 'error', message: 'A família precisa de ao menos um Responsável.' }));
    render(<RemoveGuardianButton guardianId="bruno" guardianName="Bruno" action={action} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Bruno' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remover Bruno' }));
    expect(await screen.findByText('A família precisa de ao menos um Responsável.')).toBeInTheDocument();
  });
});
