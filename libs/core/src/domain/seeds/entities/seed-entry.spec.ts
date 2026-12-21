import { createAdjustment, createGift, markGiftSeen, occurrenceSeedEntry, seedBalance } from './seed-entry.ts';

const at = new Date('2026-12-17T12:00:00-03:00');
const base = { familyId: 'f1', childId: 'ana', by: 'mom', at };

describe('Livro de Sementes', () => {
  it('o saldo soma créditos, Brindes e Ajustes de crédito e desconta Ajustes de débito', () => {
    const entries = [
      occurrenceSeedEntry({ occurrenceId: 'id-1@2026-12-17', familyId: 'f1', childId: 'ana', skill: 'home', seeds: 4, at }),
      createGift({ ...base, id: 'g1', seeds: 3 }),
      createAdjustment({ ...base, id: 'a1', direction: 'credit', seeds: 2, reason: 'Esqueci de marcar' }, 7),
      createAdjustment({ ...base, id: 'a2', direction: 'debit', seeds: 5, reason: 'Marcou duas vezes' }, 9),
    ];

    expect(seedBalance(entries)).toBe(4);
    expect(seedBalance([])).toBe(0);
  });

  it('o crédito de uma Ocorrência tem o id da Ocorrência, para entrar uma vez só', () => {
    const credit = { occurrenceId: 'id-1@2026-12-17', familyId: 'f1', childId: 'ana', skill: 'home', seeds: 4, at } as const;

    expect(occurrenceSeedEntry(credit).id).toBe(occurrenceSeedEntry(credit).id);
    expect(occurrenceSeedEntry(credit)).toMatchObject({ kind: 'occurrence', id: 'occurrence:id-1@2026-12-17', seeds: 4 });
  });

  it('CA-001-17: um Ajuste de débito maior que o saldo é rejeitado', () => {
    const debit = { ...base, id: 'a1', direction: 'debit', seeds: 6, reason: 'Marcou duas vezes' } as const;

    expect(() => createAdjustment(debit, 5)).toThrow(expect.objectContaining({ code: 'seeds.adjustment-exceeds-balance' }));
    expect(createAdjustment(debit, 6)).toMatchObject({ kind: 'adjustment', seeds: 6, by: 'mom', at });
  });

  it('CA-001-18: um Ajuste sem motivo é rejeitado', () => {
    for (const reason of ['', '   ']) {
      expect(() => createAdjustment({ ...base, id: 'a1', direction: 'credit', seeds: 1, reason }, 0)).toThrow(
        expect.objectContaining({ code: 'seeds.adjustment-reason-required' }),
      );
    }
  });

  it('um Ajuste precisa ser de um número inteiro e positivo de sementes', () => {
    for (const seeds of [0, -1, 1.5]) {
      expect(() => createAdjustment({ ...base, id: 'a1', direction: 'credit', seeds, reason: 'Engano' }, 10)).toThrow(
        expect.objectContaining({ code: 'seeds.adjustment-amount-invalid' }),
      );
    }
  });

  it('CA-001-29: um Brinde de 0 ou de 11 sementes é rejeitado', () => {
    for (const seeds of [0, 11, 2.5]) {
      expect(() => createGift({ ...base, id: 'g1', seeds })).toThrow(expect.objectContaining({ code: 'seeds.gift-out-of-range' }));
    }
    expect(createGift({ ...base, id: 'g1', seeds: 1 }).seeds).toBe(1);
    expect(createGift({ ...base, id: 'g2', seeds: 10 }).seeds).toBe(10);
  });

  it('o Brinde tem motivo opcional e nasce com o aviso ainda não visto', () => {
    const gift = createGift({ ...base, id: 'g1', seeds: 5, reason: '  ' });

    expect(gift).toMatchObject({ kind: 'gift', reason: null, seenAt: null, by: 'mom', at });
    expect(createGift({ ...base, id: 'g2', seeds: 5, reason: ' 3 blocos de foco ' }).reason).toBe('3 blocos de foco');
    const later = new Date('2026-12-17T18:00:00-03:00');
    const seen = markGiftSeen(gift, later);
    expect(seen.seenAt).toEqual(later);
    expect(markGiftSeen(seen, new Date('2026-12-18T09:00:00-03:00'))).toBe(seen);
  });
});
