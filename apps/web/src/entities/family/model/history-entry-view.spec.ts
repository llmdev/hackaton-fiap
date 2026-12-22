import type { FamilyHistoryEntry } from '@rotininha/core';
import { describeHistoryEntry, toHistoryDays } from './history-entry-view.ts';
import { familyPhotoUrl, toFamilyView } from './family-view.ts';

const entry = (over: Partial<FamilyHistoryEntry>): FamilyHistoryEntry => ({
  id: 'h',
  familyId: 'f1',
  occurredAt: new Date('2026-12-21T15:30:00.000Z'),
  action: 'family.created',
  actor: { id: 'ana', role: 'responsavel', name: 'Ana' },
  subject: null,
  ...over,
});

describe('histórico da Família na tela', () => {
  it('descreve cada ação com o nome gravado e "Você" para quem está vendo', () => {
    expect(describeHistoryEntry(entry({}), 'bruno')).toBe('Ana criou a família');
    expect(describeHistoryEntry(entry({}), 'ana')).toBe('Você criou a família');
    expect(describeHistoryEntry(entry({ action: 'invite.created' }), 'bruno')).toBe('Ana gerou um convite');
    expect(describeHistoryEntry(entry({ action: 'guardian.joined', actor: { id: 'bruno', role: 'responsavel', name: 'Bruno' } }), 'ana')).toBe(
      'Bruno entrou na família pelo convite',
    );
    expect(describeHistoryEntry(entry({ action: 'family.updated', subject: { id: 'f1', name: 'Casa da Vó' } }), 'bruno')).toBe(
      'Ana editou a família, que agora se chama Casa da Vó',
    );
  });

  it('CA-002-06: a remoção mostra o nome de quem saiu, mesmo depois de sair', () => {
    const removed = entry({ action: 'guardian.removed', subject: { id: 'bruno', name: 'Bruno' } });
    expect(describeHistoryEntry(removed, 'ana')).toBe('Você tirou Bruno da família');
    expect(describeHistoryEntry(removed, 'carla')).toBe('Ana tirou Bruno da família');
    expect(describeHistoryEntry({ ...removed, subject: { id: 'ana', name: 'Ana' } }, 'carla')).toBe('Ana saiu da família');
  });

  it('agrupa por dia em São Paulo, do mais recente para o mais antigo', () => {
    const days = toHistoryDays(
      [
        entry({ id: 'a', occurredAt: new Date('2026-12-20T12:00:00.000Z') }),
        entry({ id: 'b', action: 'invite.created', occurredAt: new Date('2026-12-21T02:00:00.000Z') }),
        entry({ id: 'c', action: 'invite.created', occurredAt: new Date('2026-12-21T15:30:00.000Z') }),
      ],
      'ana',
    );
    expect(days.map((day) => [day.day, day.entries.map((item) => item.id)])).toEqual([
      ['21 de dezembro de 2026', ['c']],
      ['20 de dezembro de 2026', ['b', 'a']],
    ]);
    expect(days[0]?.entries[0]?.time).toBe('12:30');
  });

  it('a foto da Família sai pela API, com a versão da chave', () => {
    expect(familyPhotoUrl('families/f1/photo/abc')).toBe('/api/familia/foto?v=abc');
    expect(toFamilyView({ name: 'Casa', photoKey: null })).toEqual({ name: 'Casa', photoUrl: null });
  });
});
