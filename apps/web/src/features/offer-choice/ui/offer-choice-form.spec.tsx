import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { TaskView } from '@/entities/task';
import type { FormState } from '@/shared';
import type { ChoiceField } from '../api/offer-choice-action.ts';
import { OfferChoiceForm } from './offer-choice-form.tsx';

const idle = vi.fn(async (): Promise<FormState<ChoiceField>> => ({
  status: 'idle',
}));
const task = (
  id: string,
  title: string,
  overrides: Partial<TaskView> = {},
): TaskView => ({
  id,
  childId: 'lia',
  position: 0,
  title,
  icon: 'estrela',
  skill: 'movement',
  steps: [],
  recurrence: { kind: 'daily' },
  period: 'afternoon',
  schedule: null,
  timing: { kind: 'none' },
  confirmation: { kind: 'guardian' },
  seeds: 2,
  childCanReorder: false,
  ...overrides,
});
const tasks = [
  task('t1', 'Andar de bicicleta'),
  task('t2', 'Pular corda'),
  task('t3', 'Jantar', { period: 'evening' }),
  task('t4', 'Natação', { recurrence: { kind: 'weekly', weekdays: [6] } }),
];

describe('OfferChoiceForm', () => {
  it('CA-001-19: lista só as Tarefas do dia e período e libera com 2 marcadas', async () => {
    render(
      <OfferChoiceForm
        action={idle}
        nickname="Lia"
        tasks={tasks}
        today="2026-12-21"
      />,
    );
    const group = screen.getByRole('group', {
      name: 'Tarefas para escolher (2 ou 3)',
    });
    expect(group).toHaveTextContent('Andar de bicicleta');
    expect(group).not.toHaveTextContent('Jantar');
    expect(group).not.toHaveTextContent('Natação');

    const submit = screen.getByRole('button', { name: 'Oferecer a escolha' });
    expect(submit).toBeDisabled();
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Andar de bicicleta' }),
    );
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Pular corda' }),
    );
    expect(submit).toBeEnabled();
  });

  it('avisa quando o período não tem tarefas suficientes', async () => {
    render(
      <OfferChoiceForm
        action={idle}
        nickname="Lia"
        tasks={tasks}
        today="2026-12-21"
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Noite' }));
    expect(
      screen.getByText(/Lia tem só uma tarefa neste dia e período/),
    ).toBeInTheDocument();
  });
});
