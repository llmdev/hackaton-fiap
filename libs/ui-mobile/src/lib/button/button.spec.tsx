import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { createNativeTheme } from '@rotininha/design-tokens';
import { renderWithTheme } from '../../test/render.tsx';
import { Button } from './button.tsx';

describe('Button', () => {
  it('é um botão com o texto como nome e chama onPress ao tocar', async () => {
    const onPress = vi.fn();
    await renderWithTheme(<Button onPress={onPress}>Começar</Button>);

    await fireEvent.press(screen.getByRole('button', { name: 'Começar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('desabilitado não responde ao toque e avisa o leitor de tela', async () => {
    const onPress = vi.fn();
    await renderWithTheme(
      <Button onPress={onPress} disabled>
        Começar
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Começar' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('no tamanho kid tem a área de toque da criança', async () => {
    const theme = createNativeTheme();
    await renderWithTheme(
      <Button onPress={() => undefined} size="kid">
        Começar
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Começar' })).toHaveStyle({ minHeight: theme.size['target-kid'] });
  });

  it('usa as cores do tema escolhido', async () => {
    const mar = createNativeTheme({ themeId: 'mar' });
    await renderWithTheme(<Button onPress={() => undefined}>Começar</Button>, 'mar');

    expect(screen.getByRole('button', { name: 'Começar' })).toHaveStyle({ backgroundColor: mar.colors.primary });
  });
});
