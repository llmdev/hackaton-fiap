import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { calendarDate, createTask, type TaskInput } from '@rotininha/core';
import { TasksPage } from './tasks-page.tsx';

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
vi.mock('@/features/offer-choice', () => ({
  offerChoiceAction: { bind: () => vi.fn() },
  OfferChoiceForm: () => <section aria-label="Oferecer uma escolha" />,
}));

const kids = [
  {
    id: 'lia',
    familyId: 'f1',
    nickname: 'Lia',
    birthYear: 2018,
    avatarTone: 'tarde' as const,
    photoKey: null,
    createdAt: new Date(),
  },
  {
    id: 'theo',
    familyId: 'f1',
    nickname: 'Theo',
    birthYear: 2020,
    avatarTone: 'noite' as const,
    photoKey: null,
    createdAt: new Date(),
  },
];
const today = calendarDate('2026-12-21');

function task(id: string, input: Partial<TaskInput>) {
  return createTask({
    id,
    familyId: 'f1',
    childId: 'lia',
    position: 0,
    today,
    input: {
      title: id,
      icon: 'estrela',
      skill: 'home',
      recurrence: { kind: 'daily' },
      period: 'morning',
      seeds: 2,
      ...input,
    },
  });
}

describe('TasksPage', () => {
  it('sem crianças, leva ao cadastro e não oferece Nova tarefa', () => {
    render(
      <TasksPage
        familyChildren={[]}
        selectedChildId={null}
        tasks={[]}
        today={today}
      />,
    );
    expect(
      screen.getByRole('link', { name: 'Cadastre uma criança' }),
    ).toHaveAttribute('href', '/familia/criancas/nova');
    expect(screen.queryByRole('link', { name: 'Nova tarefa' })).toBeNull();
  });

  it('criança sem tarefas: convida a criar a primeira para ela', () => {
    render(
      <TasksPage
        familyChildren={kids}
        selectedChildId="theo"
        tasks={[]}
        today={today}
      />,
    );
    expect(screen.getByText('Theo ainda não tem tarefas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nova tarefa' })).toHaveAttribute(
      'href',
      '/tarefas/nova?crianca=theo',
    );
    const nav = within(screen.getByRole('navigation', { name: 'Crianças' }));
    expect(nav.getByRole('link', { name: /Theo/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(nav.getByRole('link', { name: /Lia/ })).toHaveAttribute(
      'href',
      '/tarefas?crianca=lia',
    );
  });

  it('agrupa as Tarefas em manhã, tarde e noite, com recorrência, horário e sementes', () => {
    const tasks = [
      task('Arrumar a mochila', {
        schedule: { start: '07:30', end: '07:45' },
        recurrence: { kind: 'weekly', weekdays: [1, 2, 3, 4, 5] },
        seeds: 3,
      }),
      task('Ler um livro', {
        period: 'evening',
        timing: { kind: 'guided', durationMinutes: 20, minimumTime: false },
        seeds: 1,
      }),
    ];
    render(
      <TasksPage
        familyChildren={kids}
        selectedChildId="lia"
        tasks={tasks}
        today={today}
        notice="editada"
      />,
    );

    expect(screen.getByText('Alterações salvas')).toBeInTheDocument();
    const morning = within(screen.getByRole('region', { name: 'Manhã' }));
    expect(
      morning.getByText('Segunda a sexta. 07:30 às 07:45'),
    ).toBeInTheDocument();
    expect(morning.getByText('3 sementes')).toBeInTheDocument();
    expect(
      morning.getByRole('link', { name: 'Editar Arrumar a mochila' }),
    ).toHaveAttribute('href', '/tarefas/Arrumar%20a%20mochila');
    expect(
      within(screen.getByRole('region', { name: 'Tarde' })).getByText(
        'Nada neste período.',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Noite' })).getByText(
        'Todo dia. Guiada, 20 min',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Oferecer uma escolha' }),
    ).toBeInTheDocument();
  });
});
