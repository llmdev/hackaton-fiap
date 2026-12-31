import { fireEvent, screen } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { myDay } from '../../../shared/testing/day-fixtures.ts';
import { renderInApp } from '../../../shared/testing/render.tsx';
import { ReorderControls } from './reorder-controls.tsx';

const api = vi.hoisted(() => ({ reorderMyTask: vi.fn() }));
vi.mock('../../../shared/api/index.ts', () => ({
  api,
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : 'erro'),
}));

describe('subir e descer uma Tarefa', () => {
  beforeEach(() => api.reorderMyTask.mockReset());

  it('sobe pelo botão e entrega o dia devolvido pelo servidor', async () => {
    const day = myDay({ seedBalance: 1 });
    api.reorderMyTask.mockResolvedValue(day);
    const onReordered = vi.fn();
    await renderInApp(<ReorderControls taskId="bike" title="Bicicleta" visibility={{ up: true, down: false }} onReordered={onReordered} onError={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Descer Bicicleta' }).props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Subir Bicicleta' }));
    expect(api.reorderMyTask).toHaveBeenCalledWith({ taskId: 'bike', direction: 'up' });
    expect(onReordered).toHaveBeenCalledWith(day);
  });

  it('o leitor de tela move pela ação de ajuste, sem arrastar', async () => {
    api.reorderMyTask.mockResolvedValue(myDay());
    await renderInApp(<ReorderControls taskId="bike" title="Bicicleta" visibility={{ up: true, down: true }} onReordered={vi.fn()} onError={vi.fn()} />);
    const adjustable = screen.getByLabelText('Mudar a ordem de Bicicleta');
    expect(adjustable.props.accessibilityRole).toBe('adjustable');
    // O grupo recebe o foco do leitor de tela; os botões seguem disponíveis para o toque.
    expect(adjustable.props.accessible).toBe(true);
    expect(screen.getByRole('button', { name: 'Subir Bicicleta' })).toBeTruthy();
    await fireEvent(adjustable, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(api.reorderMyTask).toHaveBeenCalledWith({ taskId: 'bike', direction: 'down' });
  });

  it('CA-001-20: Tarefa que não pode mudar de lugar não mostra controles; a recusa do servidor vira aviso', async () => {
    const { unmount } = await renderInApp(
      <ReorderControls taskId="escola" title="Escola" visibility={{ up: false, down: false }} onReordered={vi.fn()} onError={vi.fn()} />,
    );
    expect(screen.queryByRole('button')).toBeNull();
    await unmount();

    api.reorderMyTask.mockRejectedValueOnce(new Error('Tarefas com horário ficam fixas na linha do tempo.'));
    const onError = vi.fn();
    await renderInApp(<ReorderControls taskId="bike" title="Bicicleta" visibility={{ up: true, down: false }} onReordered={vi.fn()} onError={onError} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Subir Bicicleta' }));
    expect(onError).toHaveBeenCalledWith('Tarefas com horário ficam fixas na linha do tempo.');
  });
});
