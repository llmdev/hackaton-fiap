import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { Switch } from './switch.tsx';

describe('Switch', () => {
  it('é um interruptor com rótulo e descrição, que liga no clique e vai no formulário', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <form>
        <Switch
          label="Tem horário marcado"
          description="Com horário, a tarefa fica fixa."
          name="hasSchedule"
          onChange={onChange}
        />
      </form>,
    );
    const control = screen.getByRole('switch', { name: 'Tem horário marcado' });
    expect(control).toHaveAccessibleDescription(
      'Com horário, a tarefa fica fixa.',
    );
    expect(control).not.toBeChecked();

    await userEvent.click(screen.getByText('Tem horário marcado'));
    expect(control).toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(
      new FormData(container.querySelector('form') ?? undefined).get(
        'hasSchedule',
      ),
    ).toBe('on');
  });

  it('controlado: segue o `checked` de quem usa', async () => {
    const onChange = vi.fn();
    render(
      <Switch
        label="A criança pode mudar a ordem"
        checked={false}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('switch')).not.toBeChecked();
  });
});
