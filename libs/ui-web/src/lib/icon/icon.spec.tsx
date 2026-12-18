import { render, screen } from '@testing-library/react';
import { Icon, iconNames } from './icon.tsx';

describe('Icon', () => {
  it('é decorativo quando não tem rótulo', () => {
    const { container } = render(<Icon name="check" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).not.toHaveAttribute('role');
  });

  it('vira imagem com nome acessível quando tem rótulo', () => {
    render(<Icon name="ajuda" label="Pedido de ajuda" />);
    expect(screen.getByRole('img', { name: 'Pedido de ajuda' })).toBeInTheDocument();
  });

  it('usa o tamanho do token pedido', () => {
    const { container } = render(<Icon name="mais" size="lg" />);
    expect(container.querySelector('svg')).toHaveClass('icon', 'lg');
  });

  it('traz os 24 ícones do design system', () => {
    expect(iconNames).toHaveLength(24);
    expect(iconNames).toContain('calendario');
  });
});
