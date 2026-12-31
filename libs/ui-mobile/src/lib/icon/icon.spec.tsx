import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { Icon } from './icon.tsx';

describe('Icon', () => {
  it('com rótulo vira imagem com nome acessível, no tamanho do token', async () => {
    await renderWithTheme(<Icon name="semente" size="xl" label="Sementes" />);
    const image = screen.getByRole('image', { name: 'Sementes' });
    expect(image).toHaveStyle({ width: 72, height: 72 });
  });

  it('sem rótulo é decorativo', async () => {
    await renderWithTheme(<Icon name="check" />);
    expect(screen.queryByRole('image')).toBeNull();
  });
});
