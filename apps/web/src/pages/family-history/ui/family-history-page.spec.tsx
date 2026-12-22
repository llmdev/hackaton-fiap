import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import type { FamilyHistoryEntry } from '@rotininha/core';
import { FamilyHistoryPage } from './family-history-page.tsx';

vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

const entries: FamilyHistoryEntry[] = [
  { id: '1', familyId: 'f1', occurredAt: new Date('2026-12-01T12:00:00.000Z'), action: 'family.created', actor: { id: 'ana', role: 'responsavel', name: 'Ana' }, subject: null },
  { id: '2', familyId: 'f1', occurredAt: new Date('2026-12-10T12:00:00.000Z'), action: 'guardian.joined', actor: { id: 'bruno', role: 'responsavel', name: 'Bruno' }, subject: null },
  {
    id: '3',
    familyId: 'f1',
    occurredAt: new Date('2026-12-11T12:00:00.000Z'),
    action: 'guardian.removed',
    actor: { id: 'ana', role: 'responsavel', name: 'Ana' },
    subject: { id: 'bruno', name: 'Bruno' },
  },
];

describe('FamilyHistoryPage', () => {
  it('CA-002-04 e CA-002-06: mostra tudo, do mais recente ao mais antigo, com o nome de quem saiu', () => {
    render(<FamilyHistoryPage entries={entries} currentGuardianId="ana" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Histórico da família' })).toBeInTheDocument();
    const days = screen.getAllByRole('region');
    expect(days.map((day) => day.getAttribute('aria-label'))).toEqual(['11 de dezembro de 2026', '10 de dezembro de 2026', '1 de dezembro de 2026']);
    expect(within(days[0] as HTMLElement).getByText('Você tirou Bruno da família')).toBeInTheDocument();
    expect(within(days[1] as HTMLElement).getByText('Bruno entrou na família pelo convite')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para a família' })).toHaveAttribute('href', '/familia');
  });

  it('sem registros, diz que está vazio', () => {
    render(<FamilyHistoryPage entries={[]} currentGuardianId="ana" />);
    expect(screen.getByText('Nada registrado ainda.')).toBeInTheDocument();
  });
});
