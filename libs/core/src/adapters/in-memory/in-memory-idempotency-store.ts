import type { IdempotencyStore } from '../../application/ports/idempotency-store.ts';

/**
 * Guarda as chaves em memória. Uma chamada simultânea com a mesma chave espera a primeira terminar,
 * como faria a transação do banco; se a primeira falhar, a chave é liberada.
 */
export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly keys = new Map<string, Promise<void>>();

  async once(key: string, action: () => Promise<void>): Promise<boolean> {
    const running = this.keys.get(key);
    if (running) {
      await running;
      return false;
    }
    const run = action();
    this.keys.set(key, run);
    try {
      await run;
      return true;
    } catch (error) {
      this.keys.delete(key);
      throw error;
    }
  }
}
