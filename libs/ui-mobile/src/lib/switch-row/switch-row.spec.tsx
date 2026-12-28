import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../test/render.tsx';
import { SwitchRow } from './switch-row.tsx';

describe('SwitchRow', () => {
  it('é um só interruptor para o leitor de tela, com o estado e a descrição como dica', async () => {
    await renderWithTheme(<SwitchRow label="Som" description="Sons de concluir e de fim do tempo." value onValueChange={() => undefined} />);

    const control = screen.getByRole('switch', { name: 'Som' });
    expect(control).toBeChecked();
    expect(control.props.accessibilityHint).toBe('Sons de concluir e de fim do tempo.');
    expect(screen.getAllByRole('switch')).toHaveLength(1);
  });

  it('tocar na linha troca o valor', async () => {
    const onValueChange = vi.fn();
    await renderWithTheme(<SwitchRow label="Som" value={false} onValueChange={onValueChange} />);

    await fireEvent.press(screen.getByRole('switch', { name: 'Som' }));

    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});
