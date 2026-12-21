import { InMemoryIdempotencyStore } from './in-memory-idempotency-store.ts';

describe('InMemoryIdempotencyStore', () => {
  it('roda a ação uma vez por chave e libera a chave se a ação falhar', async () => {
    const store = new InMemoryIdempotencyStore();
    let runs = 0;
    const action = async () => {
      runs += 1;
    };

    expect(await store.once('k', action)).toBe(true);
    expect(await store.once('k', action)).toBe(false);
    await expect(store.once('falha', () => Promise.reject(new Error('banco fora')))).rejects.toThrow('banco fora');
    expect(await store.once('falha', action)).toBe(true);
    expect(runs).toBe(2);
  });
});
