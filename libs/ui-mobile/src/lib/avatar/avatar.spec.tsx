import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { Avatar } from './avatar.tsx';

describe('Avatar', () => {
  it('mostra a inicial do apelido em maiúscula', async () => {
    await renderWithTheme(<Avatar name="lia" tone="tarde" size={56} />);
    expect(screen.getByText('L', { includeHiddenElements: true })).toBeTruthy();
  });
});
