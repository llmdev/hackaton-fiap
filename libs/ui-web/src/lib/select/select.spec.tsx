import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './select.tsx';

const skills = [
  { value: 'organization', label: 'Organização' },
  { value: 'studies', label: 'Estudos' },
];

describe('Select', () => {
  it('liga o rótulo e a dica à lista e troca a opção', async () => {
    render(
      <Select
        label="Habilidade"
        name="skill"
        options={skills}
        hint="Onde a criança ganha sementes."
        defaultValue="studies"
      />,
    );
    const select = screen.getByRole('combobox', { name: 'Habilidade' });
    expect(select).toHaveValue('studies');
    expect(select).toHaveAccessibleDescription(
      'Onde a criança ganha sementes.',
    );
    await userEvent.selectOptions(select, 'Organização');
    expect(select).toHaveValue('organization');
  });

  it('com erro, marca a lista como inválida e troca a dica pelo erro', () => {
    render(
      <Select
        label="Habilidade"
        options={skills}
        hint="Dica"
        error="Escolha uma das Habilidades da lista."
      />,
    );
    const select = screen.getByRole('combobox', { name: 'Habilidade' });
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription(
      'Escolha uma das Habilidades da lista.',
    );
  });
});
