import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { MenuButton } from './menu-button.tsx';

describe('MenuButton', () => {
  it('se apresenta como "Abrir menu", diz se o menu está aberto e chama onPress', async () => {
    const onPress = vi.fn();
    await renderWithTheme(<MenuButton onPress={onPress} expanded={false} />);

    const button = screen.getByRole('button', { name: 'Abrir menu' });
    expect(button).toBeCollapsed();

    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('com avisos, mostra o contador e o inclui no nome acessível', async () => {
    await renderWithTheme(<MenuButton onPress={() => undefined} expanded badge={2} />);

    const button = screen.getByRole('button', { name: 'Abrir menu, 2 avisos novos' });
    expect(button).toBeExpanded();
    expect(screen.getByText('2', { includeHiddenElements: true })).toBeTruthy();
  });

  it('sem avisos, não mostra contador', async () => {
    await renderWithTheme(<MenuButton onPress={() => undefined} expanded={false} badge={0} />);

    expect(screen.queryByText('0', { includeHiddenElements: true })).toBeNull();
  });
});
