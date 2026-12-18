import { render, screen } from '@testing-library/react';
import { WeekPreviewPage } from './week-preview-page.tsx';

describe('WeekPreviewPage', () => {
  it('tem um único título de página e as seções nomeadas', () => {
    render(<WeekPreviewPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Esperando você' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Agenda' })).toBeInTheDocument();
  });

  it('convida a criar a primeira tarefa quando a semana está vazia', () => {
    render(<WeekPreviewPage />);
    expect(screen.getByRole('status')).toHaveTextContent('Nenhuma tarefa nesta semana');
    expect(screen.getByRole('link', { name: 'Nova tarefa' })).toHaveAttribute('href', '/tarefas/nova');
  });
});
