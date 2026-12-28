import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { ChipGroup } from './chip-group.tsx';

const days = [
  { value: '1', label: 'S', accessibleLabel: 'Segunda' },
  { value: '2', label: 'T', accessibleLabel: 'Terça' },
  { value: '3', label: 'Q', accessibleLabel: 'Quarta' },
];

describe('ChipGroup', () => {
  it('é um grupo de checkboxes com nome completo, que envia um valor por pílula marcada', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <form>
        <ChipGroup
          label="Dias da semana"
          name="weekdays"
          options={days}
          defaultValue={['1']}
          onChange={onChange}
        />
      </form>,
    );
    expect(
      screen.getByRole('group', { name: 'Dias da semana' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Segunda' })).toBeChecked();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Quarta' }));
    expect(onChange).toHaveBeenLastCalledWith(['1', '3']);
    expect(
      new FormData(container.querySelector('form') ?? undefined).getAll(
        'weekdays',
      ),
    ).toEqual(['1', '3']);
  });

  it('mostra o erro do grupo', () => {
    render(
      <ChipGroup
        label="Dias da semana"
        options={days}
        error="Escolha pelo menos um dia da semana."
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Escolha pelo menos um dia da semana.',
    );
  });
});
