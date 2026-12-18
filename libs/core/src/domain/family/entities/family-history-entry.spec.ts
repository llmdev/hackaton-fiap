import type { FamilyHistoryEntry } from './family-history-entry.ts';
import { sortHistory } from './family-history-entry.ts';

function entry(id: string, iso: string): FamilyHistoryEntry {
  return {
    id,
    familyId: 'f',
    occurredAt: new Date(iso),
    action: 'invite.created',
    actor: { id: 'ana', role: 'responsavel', name: 'Ana' },
    subject: null,
  };
}

describe('histórico da Família', () => {
  it('ordena do mais antigo ao mais recente, mantendo a ordem de gravação no empate', () => {
    const entries = [
      entry('c', '2027-01-03T00:00:00Z'),
      entry('a', '2027-01-01T00:00:00Z'),
      entry('b1', '2027-01-02T00:00:00Z'),
      entry('b2', '2027-01-02T00:00:00Z'),
    ];
    expect(sortHistory(entries).map((item) => item.id)).toEqual(['a', 'b1', 'b2', 'c']);
  });
});
