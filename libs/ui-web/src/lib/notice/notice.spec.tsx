import { render, screen } from '@testing-library/react';
import { Button } from '../button/button.tsx';
import { Notice } from './notice.tsx';

describe('Notice', () => {
  it('é um status informativo por padrão', () => {
    render(<Notice title="Tudo pronto">A agenda da semana foi salva.</Notice>);
    const notice = screen.getByRole('status');
    expect(notice).toHaveClass('notice', 'info');
    expect(notice).toHaveTextContent('Tudo pronto');
    expect(notice).toHaveTextContent('A agenda da semana foi salva.');
  });

  it('usa alert só no tom de erro', () => {
    render(<Notice tone="danger" title="Não deu para salvar" />);
    expect(screen.getByRole('alert')).toHaveClass('danger');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it.each(['success', 'attention'] as const)('usa status no tom %s', (tone) => {
    render(<Notice tone={tone} title="Aviso" />);
    expect(screen.getByRole('status')).toHaveClass(tone);
  });

  it('mostra a ação recebida', () => {
    render(<Notice title="Tarefas esperando você" action={<Button size="sm">Confirmar</Button>} />);
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
  });
});
