import {
  adjustSeedsSchema,
  exchangeRequestSchema,
  giveGiftSchema,
  requestExchangeSchema,
  rewardFormSchema,
  seedHistoryResponseSchema,
  shopResponseSchema,
} from './rewards.ts';

const request = {
  id: 'e1',
  childId: 'ana',
  rewardId: 'r1',
  rewardName: 'Sorvete',
  seeds: 8,
  status: 'pending',
  requestedAt: '2026-12-31T12:00:00.000Z',
  decidedBy: null,
  decidedAt: null,
};

describe('schemas de Recompensas e Sementes', () => {
  it('formulário de Recompensa aceita nome e custo (vindo como texto do form) e recusa vazio ou custo inválido', () => {
    expect(rewardFormSchema.parse({ name: ' Sorvete ', seeds: '8' })).toEqual({ name: 'Sorvete', seeds: 8 });
    expect(rewardFormSchema.safeParse({ name: ' ', seeds: 8 }).success).toBe(false);
    for (const seeds of [0, 2.5, 1000, 'abc']) {
      expect(rewardFormSchema.safeParse({ name: 'Sorvete', seeds }).success).toBe(false);
    }
  });

  it('CA-001-15: o Pedido de troca exige a chave de idempotência gerada pelo app', () => {
    expect(requestExchangeSchema.parse({ rewardId: 'r1', requestKey: ' abc ' })).toEqual({ rewardId: 'r1', requestKey: 'abc' });
    expect(requestExchangeSchema.safeParse({ rewardId: 'r1', requestKey: ' ' }).success).toBe(false);
    expect(requestExchangeSchema.safeParse({ rewardId: 'r1' }).success).toBe(false);
  });

  it('CA-001-13: a Loja traz saldo, reservas, saldo disponível e quanto falta por Recompensa', () => {
    const shop = { seedBalance: 10, reservedSeeds: 8, availableSeeds: 2, rewards: [{ id: 'r1', name: 'Sorvete', seeds: 8, missingSeeds: 6 }], requests: [request] };
    expect(shopResponseSchema.parse(shop)).toEqual(shop);
    expect(exchangeRequestSchema.safeParse({ ...request, status: 'waiting' }).success).toBe(false);
  });

  it('CA-001-18: o Ajuste exige motivo e quantidade inteira positiva', () => {
    expect(adjustSeedsSchema.parse({ direction: 'debit', seeds: '3', reason: ' Marcou duas vezes ' })).toEqual({
      direction: 'debit',
      seeds: 3,
      reason: 'Marcou duas vezes',
    });
    expect(adjustSeedsSchema.safeParse({ direction: 'debit', seeds: 3, reason: '  ' }).success).toBe(false);
    expect(adjustSeedsSchema.safeParse({ direction: 'debit', seeds: 0, reason: 'Engano' }).success).toBe(false);
    expect(adjustSeedsSchema.safeParse({ direction: 'punish', seeds: 1, reason: 'Engano' }).success).toBe(false);
  });

  it('CA-001-29: o Brinde vai de 1 a 10 sementes, com motivo opcional', () => {
    expect(giveGiftSchema.parse({ seeds: '5', reason: ' 3 blocos de foco ' })).toEqual({ seeds: 5, reason: '3 blocos de foco' });
    expect(giveGiftSchema.parse({ seeds: 1, reason: '  ' })).toEqual({ seeds: 1, reason: null });
    expect(giveGiftSchema.parse({ seeds: 10 })).toEqual({ seeds: 10 });
    for (const seeds of [0, 11]) expect(giveGiftSchema.safeParse({ seeds }).success).toBe(false);
  });

  it('CA-001-28: o extrato mostra cada linha do livro com autor e data', () => {
    const history = {
      childId: 'ana',
      seedBalance: 5,
      reservedSeeds: 0,
      availableSeeds: 5,
      entries: [{ kind: 'gift', id: 'g1', seeds: 5, at: '2026-12-31T12:00:00.000Z', reason: null, by: 'mom' }],
    };
    expect(seedHistoryResponseSchema.parse(history)).toEqual(history);
    expect(seedHistoryResponseSchema.safeParse({ ...history, entries: [{ kind: 'gift', id: 'g1', seeds: 5, at: 'ontem', reason: null, by: 'mom' }] }).success).toBe(false);
  });
});
