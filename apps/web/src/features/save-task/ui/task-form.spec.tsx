import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { TaskView } from '@/entities/task';
import type { FormState } from '@/shared';
import type { TaskField } from '../model/task-form-errors.ts';
import { TaskForm } from './task-form.tsx';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const idle = vi.fn(async (): Promise<FormState<TaskField>> => ({
  status: 'idle',
}));
const kids = [
  { id: 'lia', nickname: 'Lia' },
  { id: 'theo', nickname: 'Theo' },
];

function formData(container: HTMLElement): FormData {
  return new FormData(container.querySelector('form') ?? undefined);
}

const reading: TaskView = {
  id: 't1',
  childId: 'theo',
  position: 0,
  title: 'Ler um livro',
  icon: 'estrela',
  skill: 'studies',
  steps: ['Escolha o livro'],
  recurrence: { kind: 'daily' },
  period: 'evening',
  schedule: { start: '19:00', end: '19:30' },
  timing: { kind: 'guided', durationMinutes: 20, minimumTime: true },
  confirmation: { kind: 'autonomous' },
  seeds: 4,
  childCanReorder: false,
};

describe('TaskForm', () => {
  it('recorrência semanal: os dias marcados vão no formulário, e a prévia acompanha o nome', async () => {
    const { container } = render(
      <TaskForm
        action={idle}
        familyChildren={kids}
        today="2026-12-21"
        cancelHref="/tarefas"
      />,
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Nova tarefa' }),
    ).toBeInTheDocument();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Nome da tarefa' }),
      'Arrumar a mochila',
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Alguns dias' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Quarta' }));

    expect(formData(container).getAll('weekdays')).toEqual([
      '1',
      '2',
      '4',
      '5',
    ]);
    expect(formData(container).get('repeat')).toBe('weekly');
    expect(
      screen.getByRole('complementary', { name: 'Como a criança vê' }),
    ).toHaveTextContent('Arrumar a mochila');
  });

  it('CA-001-20: ligar o horário desliga e esconde "a criança pode mudar a ordem"', async () => {
    const { container } = render(
      <TaskForm
        action={idle}
        familyChildren={kids}
        today="2026-12-21"
        cancelHref="/tarefas"
      />,
    );
    await userEvent.click(
      screen.getByRole('switch', { name: 'A criança pode mudar a ordem' }),
    );
    expect(formData(container).get('childCanReorder')).toBe('on');

    await userEvent.click(
      screen.getByRole('switch', { name: 'Tem horário marcado' }),
    );
    expect(
      screen.queryByRole('switch', { name: 'A criança pode mudar a ordem' }),
    ).toBeNull();
    expect(formData(container).get('childCanReorder')).toBeNull();
    expect(formData(container).get('start')).toBe('07:30');

    await userEvent.click(
      screen.getByRole('switch', { name: 'Tem horário marcado' }),
    );
    expect(
      screen.getByRole('switch', { name: 'A criança pode mudar a ordem' }),
    ).not.toBeChecked();
  });

  it('CA-001-03: com mais de uma criança, oferece "Todas as crianças" e explica que cria uma por criança', async () => {
    const { container } = render(
      <TaskForm
        action={idle}
        familyChildren={kids}
        defaultChildId="theo"
        today="2026-12-21"
        cancelHref="/tarefas"
      />,
    );
    expect(formData(container).get('target')).toBe('theo');
    await userEvent.click(
      screen.getByRole('radio', { name: 'Todas as crianças' }),
    );
    expect(formData(container).get('target')).toBe('all');
    expect(
      screen.getByText(/Vai criar 2 tarefas separadas/),
    ).toBeInTheDocument();
  });

  it('mostra os campos do tempo da tarefa conforme a escolha', async () => {
    render(
      <TaskForm
        action={idle}
        familyChildren={kids}
        today="2026-12-21"
        cancelHref="/tarefas"
      />,
    );
    expect(
      screen.queryByRole('spinbutton', { name: 'Duração em minutos' }),
    ).toBeNull();
    await userEvent.click(screen.getByRole('radio', { name: 'Guiada' }));
    expect(
      screen.getByRole('spinbutton', { name: 'Duração em minutos' }),
    ).toHaveValue(20);
    expect(
      screen.getByRole('switch', { name: 'Exigir o tempo todo para concluir' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Tempo máximo' }));
    expect(
      screen.getByRole('spinbutton', { name: 'Tempo máximo em minutos' }),
    ).toHaveValue(60);
  });

  it('adiciona e tira etapas', async () => {
    const { container } = render(
      <TaskForm
        action={idle}
        familyChildren={kids}
        today="2026-12-21"
        cancelHref="/tarefas"
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Adicionar etapa' }),
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Etapa 1' }),
      'Tire tudo da mochila',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Adicionar etapa' }),
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Etapa 2' }),
      'Feche a mochila',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Tirar a etapa 1' }),
    );
    expect(formData(container).getAll('steps')).toEqual(['Feche a mochila']);
  });

  it('CA-001-02: na edição, avisa que as mudanças valem a partir de amanhã e mantém a criança da Tarefa', () => {
    const { container } = render(
      <TaskForm
        action={idle}
        task={reading}
        familyChildren={kids}
        today="2026-12-21"
        cancelHref="/tarefas"
      />,
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Editar tarefa' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('As mudanças valem a partir de amanhã'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('radio', { name: 'Todas as crianças' }),
    ).toBeNull();
    const data = formData(container);
    expect(data.get('target')).toBe('theo');
    expect(data.get('title')).toBe('Ler um livro');
    expect(data.get('period')).toBe('evening');
    expect(data.get('start')).toBe('19:00');
    expect(data.get('timing')).toBe('guided');
    expect(data.get('minimumTime')).toBe('on');
    expect(data.get('confirmation')).toBe('autonomous');
    expect(
      screen.getByRole('button', { name: 'Salvar alterações' }),
    ).toBeInTheDocument();
  });

  it('sem criança cadastrada, aponta para o cadastro e não deixa salvar', () => {
    render(
      <TaskForm
        action={idle}
        familyChildren={[]}
        today="2026-12-21"
        cancelHref="/tarefas"
      />,
    );
    expect(
      screen.getByRole('link', { name: 'Cadastre uma criança' }),
    ).toHaveAttribute('href', '/familia/criancas/nova');
    expect(
      screen.getByRole('button', { name: 'Salvar tarefa' }),
    ).toBeDisabled();
  });
});
