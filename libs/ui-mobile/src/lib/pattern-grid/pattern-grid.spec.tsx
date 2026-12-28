import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { dotCenter } from './pattern-geometry.ts';
import { PatternGrid } from './pattern-grid.tsx';

const SIZE = 300;
const touch = (index: number) => {
  const { x, y } = dotCenter(index, SIZE);
  return { nativeEvent: { locationX: x, locationY: y } };
};

async function draw(points: number[]) {
  const grid = screen.getByTestId('pattern-grid');
  const [first, ...rest] = points;
  await fireEvent(grid, 'responderGrant', touch(first ?? 0));
  for (const point of rest) await fireEvent(grid, 'responderMove', touch(point));
  await fireEvent(grid, 'responderRelease', {});
}

describe('PatternGrid', () => {
  it('entrega os pontos na ordem desenhada ao soltar o dedo', async () => {
    const onComplete = vi.fn();
    await renderWithTheme(<PatternGrid size={SIZE} onComplete={onComplete} />);

    await draw([0, 3, 6, 7]);

    expect(onComplete).toHaveBeenCalledWith([0, 3, 6, 7]);
  });

  it('desenho curto não vale como tentativa', async () => {
    const onComplete = vi.fn();
    const onTooShort = vi.fn();
    await renderWithTheme(<PatternGrid size={SIZE} onComplete={onComplete} onTooShort={onTooShort} />);

    await draw([0, 4]);

    expect(onComplete).not.toHaveBeenCalled();
    expect(onTooShort).toHaveBeenCalledTimes(1);
  });

  it('tem nome para o leitor de tela e anuncia a mensagem', async () => {
    await renderWithTheme(<PatternGrid size={SIZE} onComplete={() => undefined} message="Desenhe o seu caminho" />);

    expect(screen.getByLabelText('Grade para desenhar o caminho')).toBeTruthy();
    // Leitor de tela: a dica aponta para "Entrar sem desenho" (ADR-0028).
    expect(screen.getByLabelText('Grade para desenhar o caminho').props.accessibilityHint).toMatch(/Entrar sem desenho/);
    expect(screen.getByText('Desenhe o seu caminho')).toBeTruthy();
  });

  it('pausada, não aceita toque', async () => {
    const onComplete = vi.fn();
    await renderWithTheme(<PatternGrid size={SIZE} onComplete={onComplete} status="locked" />);

    expect(screen.getByTestId('pattern-grid')).toBeDisabled();
    expect(screen.getByTestId('pattern-grid').props.onStartShouldSetResponder()).toBe(false);
  });
});
