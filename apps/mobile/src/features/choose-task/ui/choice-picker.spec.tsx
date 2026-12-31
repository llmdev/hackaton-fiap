import { fireEvent, screen } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PendingChoiceDto } from '@rotininha/contracts';
import { myDay } from '../../../shared/testing/day-fixtures.ts';
import { renderInApp } from '../../../shared/testing/render.tsx';
import { ChoicePicker } from './choice-picker.tsx';

const api = vi.hoisted(() => ({ chooseMyTask: vi.fn() }));
vi.mock('../../../shared/api/index.ts', () => ({
  api,
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : 'erro'),
}));

const choice: PendingChoiceDto = {
  choiceId: 'c1',
  period: 'afternoon',
  options: [
    { taskId: 'plantas', title: 'Regar as plantas', icon: 'casa', skill: 'home', seeds: 2 },
    { taskId: 'desenho', title: 'Fazer um desenho', icon: 'estrela', skill: 'studies', seeds: 3 },
  ],
};

describe('Eu escolho', () => {
  beforeEach(() => api.chooseMyTask.mockReset());

  it('CA-001-19: marcar uma opção não grava; confirmar grava e entrega o dia atualizado', async () => {
    const day = myDay();
    api.chooseMyTask.mockResolvedValue(day);
    const onChosen = vi.fn();
    await renderInApp(<ChoicePicker choice={choice} onChosen={onChosen} />);

    // O grupo não é um elemento acessível próprio (senão esconderia as opções): o nome vem do rótulo.
    expect(screen.getByLabelText('O que você quer fazer à tarde?').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('button', { name: 'Toque em uma opção' }).props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.press(screen.getByRole('radio', { name: 'Fazer um desenho, 3 sementes' }));
    expect(api.chooseMyTask).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Fazer um desenho, 3 sementes', checked: true })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Escolher Fazer um desenho' }));
    expect(api.chooseMyTask).toHaveBeenCalledWith('c1', 'desenho');
    expect(onChosen).toHaveBeenCalledWith(day);
  });

  it('a recusa do servidor aparece como aviso', async () => {
    api.chooseMyTask.mockRejectedValueOnce(new Error('A escolha deste período já foi feita.'));
    await renderInApp(<ChoicePicker choice={choice} onChosen={vi.fn()} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Regar as plantas, 2 sementes' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Escolher Regar as plantas' }));
    expect(await screen.findByText('A escolha deste período já foi feita.')).toBeTruthy();
  });
});
