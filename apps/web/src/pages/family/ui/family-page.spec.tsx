import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { FamilyPage } from './family-page.tsx';

vi.mock('@/features/create-invite', () => ({ InviteGenerator: () => <button type="button">Gerar convite</button> }));

const guardians = [
  { id: 'ana', name: 'Ana Silva', joinedAt: new Date('2026-12-01T12:00:00.000Z') },
  { id: 'bruno', name: 'Bruno Silva', joinedAt: new Date('2026-12-10T12:00:00.000Z') },
];

const kids = [
  { id: 'lia', familyId: 'f1', nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde' as const, photoKey: null, createdAt: new Date() },
  { id: 'theo', familyId: 'f1', nickname: 'Theo', birthYear: 2020, avatarTone: 'noite' as const, photoKey: 'families/f1/children/theo/p1', createdAt: new Date() },
];

describe('FamilyPage', () => {
  it('lista os Responsáveis, marca quem está vendo e oferece o convite', () => {
    render(<FamilyPage familyName="Família Silva" currentGuardianId="ana" guardians={guardians} familyChildren={[]} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Família Silva' })).toBeInTheDocument();
    const section = within(screen.getByRole('region', { name: 'Responsáveis' }));
    expect(section.getAllByRole('listitem')).toHaveLength(2);
    expect(section.getByText('Ana Silva (você)')).toBeInTheDocument();
    expect(section.getByText('Na família desde 10 de dezembro de 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerar convite' })).toBeInTheDocument();
  });

  it('lista as Crianças com avatar ou foto e leva ao cadastro e à edição', () => {
    render(<FamilyPage familyName="Família Silva" currentGuardianId="ana" guardians={guardians} familyChildren={kids} />);
    const section = within(screen.getByRole('region', { name: 'Crianças' }));
    expect(section.getAllByRole('listitem')).toHaveLength(2);
    expect(section.getByText('Nasceu em 2018')).toBeInTheDocument();
    expect(section.getByText('Nasceu em 2020. Com foto')).toBeInTheDocument();
    expect(section.getByRole('link', { name: 'Cadastrar criança' })).toHaveAttribute('href', '/familia/criancas/nova');
    expect(section.getByRole('link', { name: 'Editar Theo' })).toHaveAttribute('href', '/familia/criancas/theo');
  });

  it('sem Crianças, convida a cadastrar a primeira; depois de excluir, avisa', () => {
    render(<FamilyPage familyName="Família Silva" currentGuardianId="ana" guardians={guardians} familyChildren={[]} childDeleted />);
    expect(screen.getByText('Cadastre a primeira criança para montar a rotina dela.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('O cadastro foi excluído');
  });
});
