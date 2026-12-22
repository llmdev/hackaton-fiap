import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { Segmented } from './segmented.tsx';

const tones = [
  { value: 'manha', label: 'Manhã' },
  { value: 'tarde', label: 'Tarde' },
  { value: 'noite', label: 'Noite' },
] as const;

describe('Segmented', () => {
  it('é um grupo de rádios com o rótulo como nome e marca a opção inicial', () => {
    render(<Segmented label="Cor" options={tones} defaultValue="tarde" />);
    expect(screen.getByRole('radiogroup', { name: 'Cor' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Tarde' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Manhã' })).toHaveAttribute('aria-checked', 'false');
  });

  it('troca no clique e nas setas, avisa a mudança e envia o valor no formulário', async () => {
    const onChange = vi.fn();
    const { container } = render(<Segmented label="Cor" name="avatarTone" options={tones} defaultValue="manha" onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Noite' }));
    expect(onChange).toHaveBeenLastCalledWith('noite');
    expect(container.querySelector('input[name="avatarTone"]')).toHaveValue('noite');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Manhã' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Manhã' })).toHaveFocus();
  });
});
