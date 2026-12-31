import { InMemoryIdempotencyStore } from './in-memory-idempotency-store.ts';

const f1 = { familyId: 'f1' };

describe('InMemoryIdempotencyStore', () => {
  it('roda a ação uma vez por chave e libera a chave se a ação falhar', async () => {
    const store = new InMemoryIdempotencyStore();
    let runs = 0;
    const action = async () => {
      runs += 1;
    };

    expect(await store.once('k', action, f1)).toBe(true);
    expect(await store.once('k', action, f1)).toBe(false);
    await expect(store.once('falha', () => Promise.reject(new Error('banco fora')), f1)).rejects.toThrow('banco fora');
    expect(await store.once('falha', action, f1)).toBe(true);
    expect(runs).toBe(2);
  });

  it('anota o dono da chave que rodou e esquece o de uma ação que falhou', async () => {
    const store = new InMemoryIdempotencyStore();

    await store.once('k', async () => undefined, { familyId: 'f1', childId: 'ana' });
    await expect(store.once('falha', () => Promise.reject(new Error('x')), { familyId: 'f1' })).rejects.toThrow('x');

    expect(store.owners.get('k')).toEqual({ familyId: 'f1', childId: 'ana' });
    expect(store.owners.has('falha')).toBe(false);
  });
});
