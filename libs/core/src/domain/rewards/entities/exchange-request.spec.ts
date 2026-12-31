import type { SeedEntry } from '../../seeds/entities/seed-entry.ts';
import { seedBalance } from '../../seeds/entities/seed-entry.ts';
import { approveExchange, availableSeeds, type ExchangeRequest, rejectExchange, requestExchange, reservedSeeds } from './exchange-request.ts';
import type { Reward } from './reward.ts';

const at = new Date('2026-12-21T12:00:00-03:00');
const later = new Date('2026-12-21T18:00:00-03:00');
const sorvete: Reward = { id: 'r1', familyId: 'f1', name: 'Sorvete', seeds: 8, archivedAt: null };
const credit = (seeds: number): SeedEntry => ({ kind: 'gift', id: `g${seeds}`, familyId: 'f1', childId: 'ana', seeds, reason: null, by: 'mom', at, seenAt: null });

function pending(overrides: Partial<ExchangeRequest> = {}): ExchangeRequest {
  return { ...requestExchange({ id: 'x1', childId: 'ana', requestKey: 'k1', reward: sorvete, at }, 10), ...overrides };
}

describe('Pedido de troca', () => {
  it('reserva o custo da Recompensa, copiando nome e custo, e aguarda decisão', () => {
    const request = pending();

    expect(request).toMatchObject({ familyId: 'f1', childId: 'ana', rewardId: 'r1', rewardName: 'Sorvete', seeds: 8, status: 'pending' });
    expect(availableSeeds([credit(10)], [request])).toBe(2);
  });

  it('com saldo disponível insuficiente, recusa com código estável e diz quanto falta, sem repreender', () => {
    const attempt = () => requestExchange({ id: 'x1', childId: 'ana', requestKey: 'k1', reward: sorvete, at }, 2);

    expect(attempt).toThrow(expect.objectContaining({ code: 'exchange.insufficient-seeds' }));
    expect(attempt).toThrow('Faltam 6 sementes para Sorvete. Continue cuidando da sua rotina que você chega lá!');
  });

  it('só os Pedidos aguardando contam como reserva', () => {
    expect(reservedSeeds([pending(), pending({ id: 'x2', status: 'approved' }), pending({ id: 'x3', status: 'rejected' })])).toBe(8);
  });

  it('aprovar vira débito no livro, uma única vez', () => {
    const { request, debit } = approveExchange(pending(), 'mom', later);

    expect(request).toMatchObject({ status: 'approved', decidedBy: 'mom', decidedAt: later });
    expect(debit).toMatchObject({ kind: 'exchange', id: 'exchange:x1', seeds: 8, by: 'mom', rewardName: 'Sorvete' });
    expect(debit && seedBalance([credit(10), debit])).toBe(2);
    expect(availableSeeds(debit ? [credit(10), debit] : [], [request])).toBe(2);
    expect(approveExchange(request, 'dad', later)).toEqual({ request, debit: null });
  });

  it('recusar devolve a reserva; um Pedido decidido não muda de decisão', () => {
    const rejected = rejectExchange(pending(), 'mom', later);

    expect(rejected).toMatchObject({ status: 'rejected', decidedBy: 'mom' });
    expect(availableSeeds([credit(10)], [rejected])).toBe(10);
    expect(rejectExchange(rejected, 'dad', later)).toBe(rejected);
    expect(() => approveExchange(rejected, 'dad', later)).toThrow(expect.objectContaining({ code: 'exchange.already-decided' }));
    expect(() => rejectExchange(approveExchange(pending(), 'mom', later).request, 'dad', later)).toThrow(
      expect.objectContaining({ code: 'exchange.already-decided' }),
    );
  });

  it('exige a chave de idempotência', () => {
    expect(() => requestExchange({ id: 'x1', childId: 'ana', requestKey: ' ', reward: sorvete, at }, 10)).toThrow(
      expect.objectContaining({ code: 'exchange.request-key-required' }),
    );
  });
});
