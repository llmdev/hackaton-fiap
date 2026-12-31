import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type Mock, vi } from 'vitest';
import { DEFAULT_PREFERENCES } from '@rotininha/core';
import type { FormState } from '@/shared';
import type { PreferencesField } from '../api/save-preferences-action.ts';
import { PreferencesForm } from './preferences-form.tsx';

const saved = { ...DEFAULT_PREFERENCES, fontSize: 2 as const, palette: 'mar' as const };

type SaveAction = (previous: FormState<PreferencesField>, formData: FormData) => Promise<FormState<PreferencesField>>;

function renderForm(action: Mock<SaveAction> = vi.fn<SaveAction>(async () => ({ status: 'idle' }))) {
  const result = render(<PreferencesForm action={action} nickname="Lia" preferences={saved} signInWithoutPattern={false} />);
  return { ...result, action };
}

describe('PreferencesForm', () => {
  it('cada grupo é um fieldset com legenda, e cada opção tem nome acessível', () => {
    renderForm();
    for (const legend of ['Leitura', 'Cores', 'Jeito de usar', 'Entrada no celular']) {
      expect(screen.getByRole('group', { name: legend })).toBeInTheDocument();
    }
    expect(screen.getByRole('radio', { name: 'Grande' })).toHaveAttribute('aria-checked', 'true');
    expect(within(screen.getByRole('radiogroup', { name: 'Paleta' })).getByRole('radio', { name: 'Mar' })).toHaveAttribute('aria-checked', 'true');
    for (const name of ['Fonte para dislexia', 'Alto contraste', 'Modo simples', 'Movimento reduzido', 'Som', 'Entrar sem desenho']) {
      expect(screen.getByRole('switch', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('switch', { name: 'Entrar sem desenho' })).toHaveAccessibleDescription(/O app abre direto no dia de Lia/);
  });

  it('pelo teclado: setas trocam a letra, espaço liga o interruptor, e a prévia acompanha', async () => {
    const { container } = renderForm();
    const preview = container.querySelector('[data-theme-preview]');
    expect(preview).toHaveAttribute('data-theme-preview', 'mar');
    expect(preview).toHaveAttribute('aria-hidden', 'true');

    await userEvent.tab();
    expect(screen.getByRole('radio', { name: 'Grande' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Maior' })).toHaveAttribute('aria-checked', 'true');
    expect(container.querySelector('input[name="fontSize"]')).toHaveValue('3');

    screen.getByRole('switch', { name: 'Alto contraste' }).focus();
    await userEvent.keyboard(' ');
    expect(screen.getByRole('switch', { name: 'Alto contraste' })).toBeChecked();
    expect(preview).toHaveAttribute('data-theme-preview', 'contraste');
  });

  it('envia tudo no formulário, anuncia o resultado e não desfaz as escolhas na tela', async () => {
    const action = vi.fn(async (_previous: FormState<PreferencesField>, _formData: FormData): Promise<FormState<PreferencesField>> => ({
      status: 'success',
      message: 'Preferências salvas.',
    }));
    renderForm(action);
    await userEvent.click(screen.getByRole('switch', { name: 'Som' }));
    await userEvent.click(screen.getByRole('switch', { name: 'Alto contraste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar preferências' }));

    const formData = action.mock.calls[0]?.[1];
    expect(formData?.get('fontSize')).toBe('2');
    expect(formData?.get('palette')).toBe('mar');
    expect(formData?.get('sound')).toBeNull();
    expect(formData?.get('highContrast')).toBe('on');
    expect(await screen.findByRole('status')).toHaveTextContent('Preferências salvas.');
    expect(screen.getByRole('switch', { name: 'Alto contraste' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Som' })).not.toBeChecked();
  });

  it('salvando pelo teclado, o foco fica no botão e um segundo envio é ignorado', async () => {
    let finish: (state: FormState<PreferencesField>) => void = () => undefined;
    const action = vi.fn(
      (_previous: FormState<PreferencesField>, _formData: FormData) =>
        new Promise<FormState<PreferencesField>>((resolve) => {
          finish = resolve;
        }),
    );
    renderForm(action);
    const save = screen.getByRole('button', { name: 'Salvar preferências' });
    save.focus();
    await userEvent.keyboard('{Enter}');

    const saving = await screen.findByRole('button', { name: 'Salvando…' });
    expect(saving).toHaveFocus();
    expect(saving).toHaveAttribute('aria-disabled', 'true');
    expect(saving).toBeEnabled();
    await userEvent.keyboard('{Enter}');
    expect(action).toHaveBeenCalledTimes(1);

    finish({ status: 'success', message: 'Preferências salvas.' });
    expect(await screen.findByRole('status')).toHaveTextContent('Preferências salvas.');
    expect(screen.getByRole('button', { name: 'Salvar preferências' })).toHaveFocus();
  });
});
