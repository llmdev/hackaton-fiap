import { describe, expect, it } from 'vitest';
import { Text } from 'react-native';
import { screen } from '@testing-library/react-native';
import { createNativeTheme } from '@rotininha/design-tokens';
import { renderWithTheme } from '../../test/render.tsx';
import { Card } from './card.tsx';

describe('Card', () => {
  it('o cartão comum usa a superfície e o de agora, a borda e o fundo do primário', async () => {
    const theme = createNativeTheme();
    await renderWithTheme(
      <>
        <Card>
          <Text>Comum</Text>
        </Card>
        <Card emphasis="current">
          <Text>Agora</Text>
        </Card>
      </>,
    );
    expect(screen.getByText('Comum').parent).toHaveStyle({ backgroundColor: theme.colors.surface });
    expect(screen.getByText('Agora').parent).toHaveStyle({ backgroundColor: theme.colors['primary-soft'], borderColor: theme.colors.primary });
  });
});
