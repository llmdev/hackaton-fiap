import { render, screen } from '@testing-library/react';
import { Logo } from './logo.tsx';

describe('Logo', () => {
  it('tem o nome do produto como nome acessível', () => {
    render(<Logo />);
    expect(screen.getByRole('img', { name: 'Rotininha' })).toBeInTheDocument();
  });

  it('mostra o nome na assinatura e esconde no símbolo', () => {
    const { rerender } = render(<Logo />);
    expect(screen.getByText('rotininha')).toBeInTheDocument();
    rerender(<Logo variant="simbolo" />);
    expect(screen.queryByText('rotininha')).not.toBeInTheDocument();
  });
});
