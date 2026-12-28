import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react-native';
import { createNativeTheme } from '@rotininha/design-tokens';
import { renderWithTheme } from '../../test/render.tsx';
import { Notice } from './notice.tsx';

describe('Notice', () => {
  it('mostra título e texto com o fundo do tom', async () => {
    const theme = createNativeTheme();
    await renderWithTheme(
      <Notice tone="success" title="Celular ligado à família">
        As crianças já podem entrar.
      </Notice>,
    );

    expect(screen.getByText('Celular ligado à família')).toBeTruthy();
    expect(screen.getByText('As crianças já podem entrar.')).toBeTruthy();
    expect(screen.getByRole('summary')).toHaveStyle({ backgroundColor: theme.colors['success-soft'] });
  });

  it('erro é anunciado como alerta', async () => {
    await renderWithTheme(<Notice tone="danger">Não deu para entrar agora.</Notice>);
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});
