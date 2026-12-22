import { render, screen } from '@testing-library/react';
import { Avatar, avatarInitials } from './avatar.tsx';

describe('Avatar', () => {
  it('mostra até duas iniciais sobre o tom e tem o nome como rótulo', () => {
    render(<Avatar name="Lia Bia Souza" tone="noite" />);
    const avatar = screen.getByRole('img', { name: 'Lia Bia Souza' });
    expect(avatar).toHaveTextContent('LB');
    expect(avatar).toHaveClass('avatar', 'noite', 'md');
  });

  it('mostra a foto no lugar das iniciais, sem repetir o nome no alt', () => {
    const { container } = render(<Avatar name="Theo" src="/api/criancas/theo/foto" size="xl" />);
    const photo = container.querySelector('img');
    expect(photo).toHaveAttribute('src', '/api/criancas/theo/foto');
    expect(photo).toHaveAttribute('alt', '');
    expect(screen.getByRole('img', { name: 'Theo' })).not.toHaveTextContent('T');
  });

  it('calcula as iniciais sem espaços sobrando', () => {
    expect(avatarInitials('  ana   clara ')).toBe('AC');
    expect(avatarInitials('')).toBe('');
  });
});
