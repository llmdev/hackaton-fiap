import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { defaultPreferences } from '@rotininha/contracts';
import { ThemeProvider } from '@rotininha/ui-mobile';
import { PaletteSoundForm } from './palette-sound-form.tsx';

vi.mock('../../../shared/api/index.ts', () => ({
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : 'erro'),
}));

function renderForm(onChange = vi.fn(async () => undefined), preferences = defaultPreferences) {
  return render(
    <ThemeProvider>
      <PaletteSoundForm preferences={preferences} onChange={onChange} />
    </ThemeProvider>,
  );
}

describe('Cores e som da Criança', () => {
  it('CA-002-12: só há paleta e som; nada de tamanho da letra ou outros ajustes', async () => {
    await renderForm();

    expect(screen.getByLabelText('Cores').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'Sol' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Som' })).toBeChecked();
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    expect(screen.queryByText(/letra|dislexia|simples|movimento|desenho/i)).toBeNull();
    expect(screen.queryByRole('radio', { name: /Grande|Maior|Máxima/ })).toBeNull();
  });

  it('CA-002-12: trocar a paleta e o som salva na hora e anuncia ao leitor de tela', async () => {
    const announce = vi.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    const onChange = vi.fn(async () => undefined);
    await renderForm(onChange);

    await fireEvent.press(screen.getByRole('radio', { name: 'Bosque' }));
    await fireEvent.press(screen.getByRole('switch', { name: 'Som' }));

    expect(onChange).toHaveBeenNthCalledWith(1, { palette: 'bosque' });
    expect(onChange).toHaveBeenNthCalledWith(2, { sound: false });
    expect(announce).toHaveBeenCalledWith('Cores trocadas para Bosque.');
  });

  it('recusa do servidor vira aviso', async () => {
    await renderForm(vi.fn(async () => Promise.reject(new Error('Não deu para salvar agora.'))));

    await fireEvent.press(screen.getByRole('radio', { name: 'Mar' }));

    expect(await screen.findByText('Não deu para salvar agora.')).toBeTruthy();
  });

  it('com alto contraste, explica por que as cores não mudam', async () => {
    await renderForm(undefined, { ...defaultPreferences, contrast: 'high' });
    expect(screen.getByText(/alto contraste está ligado/)).toBeTruthy();
  });
});
