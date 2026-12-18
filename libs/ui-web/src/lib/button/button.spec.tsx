import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { Button, buttonClassName } from './button.tsx';

describe('Button', () => {
  it('é um botão primário de tamanho médio por padrão, que não envia formulário', () => {
    render(<Button>Salvar tarefa</Button>);
    const button = screen.getByRole('button', { name: 'Salvar tarefa' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('button', 'primary', 'md');
  });

  it('aplica variante, tamanho e largura total', () => {
    render(
      <Button variant="help" size="kid" block>
        Preciso de ajuda
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Preciso de ajuda' })).toHaveClass('help', 'kid', 'block');
  });

  it('chama onClick ao clicar', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Confirmar</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('não chama onClick quando desabilitado', async () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} disabled>
        Confirmar
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('mantém o ícone decorativo e o nome vindo do texto', () => {
    render(<Button icon="mais">Nova tarefa</Button>);
    const button = screen.getByRole('button', { name: 'Nova tarefa' });
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('aceita botão só com ícone quando há aria-label', () => {
    render(<Button variant="quiet" icon="seta" aria-label="Próxima semana" />);
    expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeInTheDocument();
  });

  it('pode enviar formulário quando pedido', () => {
    render(<Button type="submit">Entrar</Button>);
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveAttribute('type', 'submit');
  });

  it('entrega as mesmas classes para estilizar um link como botão', () => {
    render(
      <a href="/tarefas/nova" className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
        Nova tarefa
      </a>,
    );
    expect(screen.getByRole('link', { name: 'Nova tarefa' })).toHaveClass('button', 'secondary', 'sm');
  });
});
