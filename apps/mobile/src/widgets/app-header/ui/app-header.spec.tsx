import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@rotininha/ui-mobile';
import { AppHeader } from './app-header.tsx';

const router = vi.hoisted(() => ({ navigate: vi.fn(), pathname: '/meu-dia' }));

vi.mock('expo-router', () => ({
  usePathname: () => router.pathname,
  useRouter: () => ({ navigate: router.navigate }),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function renderHeader(variant: 'hero' | 'compact' = 'hero') {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <AppHeader title="Meu dia" subtitle="Um passo de cada vez." variant={variant} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('AppHeader', () => {
  beforeEach(() => {
    router.navigate.mockClear();
    router.pathname = '/meu-dia';
  });

  it('mostra o título como cabeçalho e o subtítulo', async () => {
    await renderHeader();

    expect(screen.getByRole('header', { name: 'Meu dia' })).toBeTruthy();
    expect(screen.getByText('Um passo de cada vez.')).toBeTruthy();
  });

  it('abre o menu com os destinos do protótipo, marcando a tela atual', async () => {
    await renderHeader();

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));

    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeExpanded();
    expect(screen.getByRole('link', { name: 'Meu dia' })).toBeSelected();
    for (const soon of ['Sessão de foco', 'Loja de trocas', 'Conversa']) {
      expect(screen.getByRole('link', { name: `${soon}, em breve` })).toBeDisabled();
    }
    expect(screen.getByRole('link', { name: 'Cores e som' })).toBeEnabled();
  });

  it('tocar na tela atual só fecha o menu, sem navegar', async () => {
    await renderHeader();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));

    await fireEvent.press(screen.getByRole('link', { name: 'Meu dia' }));

    expect(router.navigate).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Abrir menu', includeHiddenElements: true })).toBeCollapsed();
  });

  it('em outra tela, tocar em "Meu dia" navega para o dia da Criança', async () => {
    router.pathname = '/outra';
    await renderHeader('compact');
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));

    await fireEvent.press(screen.getByRole('link', { name: 'Meu dia' }));

    expect(router.navigate).toHaveBeenCalledWith('/meu-dia');
  });
});
