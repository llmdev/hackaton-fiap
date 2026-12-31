import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { OptionCard } from './option-card.tsx';

describe('OptionCard', () => {
  it('é um radio com o estado marcado e o detalhe no nome acessível', async () => {
    const onPress = vi.fn();
    await renderWithTheme(
      <>
        <OptionCard label="Regar as plantas" detail="2 sementes" selected={false} onPress={onPress} />
        <OptionCard label="Fazer um desenho" selected onPress={() => undefined} />
      </>,
    );
    const plants = screen.getByRole('radio', { name: 'Regar as plantas, 2 sementes' });
    expect(plants.props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByRole('radio', { name: 'Fazer um desenho', checked: true })).toBeTruthy();
    await fireEvent.press(plants);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('desabilitada não responde ao toque', async () => {
    const onPress = vi.fn();
    await renderWithTheme(<OptionCard label="Regar" selected={false} disabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Regar' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
