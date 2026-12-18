import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TextField } from './text-field.tsx';

describe('TextField', () => {
  it('liga o rótulo visível ao campo', () => {
    render(<TextField label="E-mail" type="email" />);
    const input = screen.getByLabelText('E-mail');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('descreve o campo com a dica', () => {
    render(<TextField label="Nome da criança" hint="Como ela gosta de ser chamada." />);
    expect(screen.getByLabelText('Nome da criança')).toHaveAccessibleDescription('Como ela gosta de ser chamada.');
  });

  it('troca a dica pelo erro e marca o campo como inválido', () => {
    render(<TextField label="Senha" hint="Pelo menos 8 caracteres." error="A senha precisa de 8 caracteres." />);
    const input = screen.getByLabelText('Senha');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('A senha precisa de 8 caracteres.');
    expect(screen.queryByText('Pelo menos 8 caracteres.')).not.toBeInTheDocument();
  });

  it('respeita o id recebido', () => {
    render(<TextField id="email" label="E-mail" hint="Usamos para entrar." />);
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-describedby', 'email-hint');
  });

  it('aceita digitação', async () => {
    render(<TextField label="Título da tarefa" />);
    const input = screen.getByLabelText('Título da tarefa');
    await userEvent.type(input, 'Escovar os dentes');
    expect(input).toHaveValue('Escovar os dentes');
  });
});
