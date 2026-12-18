import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { Drawer } from './drawer.tsx';
import { DrawerItem } from './drawer-item.tsx';

function Menu({ open, onClose, onNavigate }: { open: boolean; onClose: () => void; onNavigate: (to: string) => void }) {
  return (
    <Drawer open={open} onClose={onClose} accessibilityLabel="Menu">
      <DrawerItem label="Meu dia" current onPress={() => onNavigate('meu-dia')} />
      <DrawerItem label="Loja de trocas" badge={3} onPress={() => onNavigate('loja')} />
      <DrawerItem label="Conversa" comingSoon onPress={() => onNavigate('conversa')} />
    </Drawer>
  );
}

describe('Drawer', () => {
  it('fechada, não mostra os itens', async () => {
    await renderWithTheme(<Menu open={false} onClose={() => undefined} onNavigate={() => undefined} />);

    expect(screen.queryByRole('link', { name: 'Meu dia' })).toBeNull();
  });

  it('aberta, marca o item da tela atual e navega ao tocar num item', async () => {
    const onNavigate = vi.fn();
    await renderWithTheme(<Menu open onClose={() => undefined} onNavigate={onNavigate} />);

    expect(screen.getByRole('link', { name: 'Meu dia' })).toBeSelected();
    await fireEvent.press(screen.getByRole('link', { name: 'Loja de trocas, 3 novos' }));

    expect(onNavigate).toHaveBeenCalledWith('loja');
  });

  it('item que ainda não existe aparece como "em breve" e não navega', async () => {
    const onNavigate = vi.fn();
    await renderWithTheme(<Menu open onClose={() => undefined} onNavigate={onNavigate} />);

    const item = screen.getByRole('link', { name: 'Conversa, em breve' });
    expect(item).toBeDisabled();
    expect(screen.getByText('Em breve', { includeHiddenElements: true })).toBeTruthy();

    await fireEvent.press(item);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('fecha pelo botão "Fechar", acessível ao leitor de tela', async () => {
    const onClose = vi.fn();
    await renderWithTheme(<Menu open onClose={onClose} onNavigate={() => undefined} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar menu' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('fecha ao tocar no véu', async () => {
    const onClose = vi.fn();
    await renderWithTheme(<Menu open onClose={onClose} onNavigate={() => undefined} />);

    await fireEvent.press(screen.getByTestId('drawer-scrim', { includeHiddenElements: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
