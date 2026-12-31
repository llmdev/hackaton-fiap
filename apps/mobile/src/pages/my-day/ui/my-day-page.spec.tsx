import { fireEvent, screen } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessibilityPreferencesProvider } from '@rotininha/ui-mobile';
import { dayItem, myDay } from '../../../shared/testing/day-fixtures.ts';
import { renderInApp } from '../../../shared/testing/render.tsx';
import { MyDayPage } from './my-day-page.tsx';

const mocks = vi.hoisted(() => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly code: string | null = null,
    ) {
      super(message);
    }
  }
  return {
    ApiError,
    router: { push: vi.fn(), replace: vi.fn(), navigate: vi.fn() },
    api: { myDay: vi.fn(), reorderMyTask: vi.fn(), chooseMyTask: vi.fn() },
    access: { me: { user: { id: 'lia', name: 'Lia', email: null }, family: { id: 'f1', name: 'Silva', role: 'crianca' } }, refresh: vi.fn() },
  };
});

vi.mock('expo-router', async () => {
  const { useEffect } = await vi.importActual<typeof import('react')>('react');
  return {
    useRouter: () => mocks.router,
    usePathname: () => '/meu-dia',
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});
vi.mock('../../../shared/session/index.ts', () => ({ useAccess: () => mocks.access }));
vi.mock('../../../shared/api/index.ts', () => ({
  api: mocks.api,
  ApiError: mocks.ApiError,
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : 'erro'),
}));

describe('Meu dia', () => {
  beforeEach(() => {
    mocks.api.myDay.mockReset();
    mocks.api.reorderMyTask.mockReset();
    mocks.router.replace.mockClear();
    mocks.access.refresh.mockReset().mockResolvedValue(undefined);
  });

  it('mostra saldo, a atividade de agora e a linha do tempo por período', async () => {
    mocks.api.myDay.mockResolvedValue(
      myDay({
        seedBalance: 22,
        items: [
          dayItem('escovar', { title: 'Escovar os dentes', period: 'morning', status: 'completed' }),
          dayItem('mochila', { title: 'Arrumar a mochila', period: 'morning', late: true, schedule: { start: '07:30', end: '07:45' } }),
          dayItem('ler', { title: 'Ler um livro', steps: ['Escolha o livro', 'Leia 10 páginas'] }),
        ],
        featuredOccurrenceId: 'ler@2027-01-04',
      }),
    );
    await renderInApp(<MyDayPage />);

    expect(await screen.findByRole('header', { name: 'Boa tarde, Lia' })).toBeTruthy();
    expect(screen.getByText('Segunda, 4 de janeiro')).toBeTruthy();
    expect(screen.getByLabelText('Você tem 22 sementes')).toBeTruthy();
    expect(screen.getByLabelText('Agora: Ler um livro, 2 sementes, Para fazer')).toBeTruthy();
    for (const period of ['Manhã', 'Tarde', 'Noite']) expect(screen.getByRole('header', { name: period })).toBeTruthy();
    expect(screen.getByLabelText('Arrumar a mochila, 07:30 às 07:45, 2 sementes, Para fazer, Atrasada')).toBeTruthy();
    expect(screen.getByText('1 de 2 feitas')).toBeTruthy();
    expect(screen.getByText('Nada marcado para este período.')).toBeTruthy();
  });

  it('CA-001-20: só a Tarefa com a permissão tem controles, e a nova ordem substitui o dia', async () => {
    const bike = dayItem('bike', { title: 'Bicicleta', canReorder: true });
    const reading = dayItem('ler', { title: 'Ler' });
    mocks.api.myDay.mockResolvedValue(myDay({ items: [reading, bike] }));
    mocks.api.reorderMyTask.mockResolvedValue(myDay({ items: [bike, reading] }));
    await renderInApp(<MyDayPage />);

    await screen.findByRole('header', { name: 'Seu dia' });
    expect(screen.queryByRole('button', { name: /Subir Ler|Descer Ler/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Subir Bicicleta' }));
    expect(mocks.api.reorderMyTask).toHaveBeenCalledWith({ taskId: 'bike', direction: 'up' });
    expect(screen.getByRole('button', { name: 'Descer Bicicleta' }).props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('mostra o "Eu escolho" enquanto há Escolha pendente', async () => {
    mocks.api.myDay.mockResolvedValue(
      myDay({
        pendingChoices: [
          {
            choiceId: 'c1',
            period: 'afternoon',
            options: [
              { taskId: 'a', title: 'Regar as plantas', icon: 'casa', skill: 'home', seeds: 2 },
              { taskId: 'b', title: 'Fazer um desenho', icon: 'estrela', skill: 'studies', seeds: 2 },
            ],
          },
        ],
      }),
    );
    await renderInApp(<MyDayPage />);
    expect(await screen.findByRole('header', { name: 'Eu escolho' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Regar as plantas, 2 sementes' })).toBeTruthy();
  });

  it('dia sem tarefas convida a puxar para atualizar; erro oferece tentar de novo', async () => {
    mocks.api.myDay.mockResolvedValueOnce(myDay()).mockRejectedValueOnce(new Error('Não deu para falar com o Rotininha agora.'));
    const { unmount } = await renderInApp(<MyDayPage />);
    expect(await screen.findByText('Seu dia está livre')).toBeTruthy();
    await unmount();

    await renderInApp(<MyDayPage />);
    expect(await screen.findByText('Não deu para abrir o seu dia')).toBeTruthy();
    mocks.api.myDay.mockResolvedValueOnce(myDay());
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Seu dia está livre')).toBeTruthy();
  });

  it('sessão que caiu volta para a porta de entrada', async () => {
    mocks.api.myDay.mockRejectedValue(new mocks.ApiError('Entre de novo.', 401));
    await renderInApp(<MyDayPage />);
    await vi.waitFor(() => expect(mocks.router.replace).toHaveBeenCalledWith('/'));
    expect(mocks.access.refresh).toHaveBeenCalled();
  });

  it('modo simples: só a atividade de agora e "Ver o dia todo", que abre a linha do tempo', async () => {
    mocks.api.myDay.mockResolvedValue(
      myDay({
        items: [dayItem('escovar', { title: 'Escovar os dentes', period: 'morning' }), dayItem('ler', { title: 'Ler um livro' })],
        featuredOccurrenceId: 'ler@2027-01-04',
      }),
    );
    await renderInApp(
      <AccessibilityPreferencesProvider simpleMode>
        <MyDayPage />
      </AccessibilityPreferencesProvider>,
    );

    expect(await screen.findByLabelText('Agora: Ler um livro, 2 sementes, Para fazer')).toBeTruthy();
    expect(screen.queryByRole('header', { name: 'Seu dia' })).toBeNull();
    expect(screen.queryByRole('header', { name: 'Manhã' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Ver o dia todo' }));

    expect(screen.getByRole('header', { name: 'Seu dia' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver só o agora' })).toBeTruthy();
  });
});
