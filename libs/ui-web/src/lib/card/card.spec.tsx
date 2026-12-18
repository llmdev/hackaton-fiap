import { render, screen } from '@testing-library/react';
import { Card } from './card.tsx';

describe('Card', () => {
  it('é um div com respiro médio por padrão', () => {
    const { container } = render(<Card>Conteúdo</Card>);
    const card = container.firstElementChild;
    expect(card?.tagName).toBe('DIV');
    expect(card).toHaveClass('card', 'padding-md');
  });

  it('vira uma região nomeada quando é section com título', () => {
    render(
      <Card as="section" aria-labelledby="t" padding="lg">
        <h2 id="t">Esperando você</h2>
      </Card>,
    );
    const region = screen.getByRole('region', { name: 'Esperando você' });
    expect(region).toHaveClass('padding-lg');
  });

  it('repassa a classe extra', () => {
    const { container } = render(<Card className="extra" padding="none" />);
    expect(container.firstElementChild).toHaveClass('card', 'padding-none', 'extra');
  });
});
