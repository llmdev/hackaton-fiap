import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { FamilyPage } from './family-page.tsx';

vi.mock('@/features/create-invite', () => ({ InviteGenerator: () => <button type="button">Gerar convite</button> }));

describe('FamilyPage', () => {
  it('lista os Responsáveis, marca quem está vendo e oferece o convite', () => {
    render(
      <FamilyPage
        familyName="Família Silva"
        currentGuardianId="ana"
        guardians={[
          { id: 'ana', name: 'Ana Silva', joinedAt: new Date('2026-12-01T12:00:00.000Z') },
          { id: 'bruno', name: 'Bruno Silva', joinedAt: new Date('2026-12-10T12:00:00.000Z') },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Família Silva' })).toBeInTheDocument();
    const list = within(screen.getByRole('list'));
    expect(list.getAllByRole('listitem')).toHaveLength(2);
    expect(list.getByText('(você)')).toBeInTheDocument();
    expect(list.getByText('Na família desde 10 de dezembro de 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerar convite' })).toBeInTheDocument();
  });
});
