import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { createNativeTheme } from '@rotininha/design-tokens';
import { renderWithTheme } from '../../test/render.tsx';
import { Segmented } from './segmented.tsx';

const palettes = [
  { value: 'sol', label: 'Sol' },
  { value: 'mar', label: 'Mar' },
  { value: 'bosque', label: 'Bosque' },
] as const;

describe('Segmented', () => {
  it('é um grupo de rádios com nome, e só a opção escolhida está marcada', async () => {
    await renderWithTheme(<Segmented label="Cores" options={palettes} value="mar" onChange={() => undefined} />);

    // O grupo não é um elemento focável (senão esconderia as opções): o nome e o papel ficam na View.
    expect(screen.getByLabelText('Cores').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'Mar' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Sol' })).not.toBeChecked();
  });

  it('avisa a nova escolha ao tocar, e não repete a que já está marcada', async () => {
    const onChange = vi.fn();
    await renderWithTheme(<Segmented label="Cores" options={palettes} value="mar" onChange={onChange} />);

    await fireEvent.press(screen.getByRole('radio', { name: 'Bosque' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Mar' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('bosque');
  });

  it('no tamanho kid cada opção tem a área de toque da criança', async () => {
    const theme = createNativeTheme();
    await renderWithTheme(<Segmented label="Cores" options={palettes} value="sol" onChange={() => undefined} size="kid" />);

    expect(screen.getByRole('radio', { name: 'Sol' })).toHaveStyle({ minHeight: theme.size['target-kid'] });
  });

  it('desabilitado não troca e avisa o leitor de tela', async () => {
    const onChange = vi.fn();
    await renderWithTheme(<Segmented label="Cores" options={palettes} value="sol" onChange={onChange} disabled />);

    await fireEvent.press(screen.getByRole('radio', { name: 'Mar' }));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Mar' })).toBeDisabled();
  });
});
