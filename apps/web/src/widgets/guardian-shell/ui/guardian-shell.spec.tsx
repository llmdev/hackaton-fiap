import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { GuardianShell } from './guardian-shell.tsx';

const navigation = vi.hoisted(() => ({ pathname: '/semana' }));

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
}));

function renderShell(props: Partial<Parameters<typeof GuardianShell>[0]> = {}) {
  return render(
    <GuardianShell {...props}>
      <h1>Conteúdo da página</h1>
    </GuardianShell>,
  );
}

describe('GuardianShell', () => {
  beforeEach(() => {
    navigation.pathname = '/semana';
  });

  it('mostra o menu principal com os itens do protótipo, na ordem', () => {
    renderShell();
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    const labels = within(nav)
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(labels).toEqual(['Semana', 'Confirmações', 'Nova tarefa', 'Chat', 'Recompensas', 'Família', 'Acessibilidade']);
  });

  it('marca o item da rota atual, inclusive em sub-rotas', () => {
    navigation.pathname = '/familia/convites';
    renderShell();
    expect(screen.getByRole('link', { name: 'Família' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Semana' })).not.toHaveAttribute('aria-current');
  });

  it('renderiza a página dentro do conteúdo principal, com atalho para pular o menu', () => {
    renderShell();
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { name: 'Conteúdo da página' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute('href', `#${main.id}`);
  });

  it('mostra o contador só quando há algo esperando', () => {
    renderShell({ counts: { confirmacoes: 4, chat: 0 } });
    expect(screen.getByLabelText('4 esperando você')).toHaveTextContent('4');
    expect(screen.queryByLabelText('0 esperando você')).not.toBeInTheDocument();
  });

  it('abre e fecha o menu recolhível das telas estreitas', async () => {
    renderShell();
    const toggle = screen.getByRole('button', { name: 'Menu' });
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', nav.id);

    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true');
    expect(nav).toHaveAttribute('data-open', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Fechar menu' }));
    expect(nav).toHaveAttribute('data-open', 'false');
  });

  it('fecha o menu recolhível ao trocar de página', async () => {
    const { rerender } = renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    navigation.pathname = '/chat';
    rerender(
      <GuardianShell>
        <h1>Chat</h1>
      </GuardianShell>,
    );
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('mostra quem está na sessão e as ações da conta no pé do menu', () => {
    renderShell({ person: { name: 'Ana Silva', familyName: 'Família Silva' }, accountActions: <button type="button">Sair</button> });
    expect(screen.getByText('Ana Silva')).toBeInTheDocument();
    expect(screen.getByText('Família Silva')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });
});
