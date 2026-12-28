import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { TextField } from './text-field.tsx';

describe('TextField', () => {
  it('tem o rótulo como nome e avisa a digitação', async () => {
    const onChangeText = vi.fn();
    await renderWithTheme(<TextField label="E-mail" value="" onChangeText={onChangeText} />);

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'ana@exemplo.com');

    expect(screen.getByText('E-mail')).toBeTruthy();
    expect(onChangeText).toHaveBeenCalledWith('ana@exemplo.com');
  });

  it('mostra o erro embaixo do campo', async () => {
    await renderWithTheme(<TextField label="Senha" value="" onChangeText={() => undefined} error="Digite a sua senha." secureTextEntry />);

    expect(screen.getByText('Digite a sua senha.')).toBeTruthy();
  });
});
