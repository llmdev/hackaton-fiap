import type { IdempotencyOwner, IdempotencyStore } from '../../application/ports/idempotency-store.ts';

/**
 * Guarda as chaves em memória. Uma chamada simultânea com a mesma chave espera a primeira terminar,
 * como faria a transação do banco; se a primeira falhar, a chave é liberada. O dono não muda nada aqui
 * (não há saldo a serializar em memória); fica anotado para os testes conferirem que o caso de uso o passa.
 */
export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly keys = new Map<string, Promise<void>>();
  /** Dono informado na primeira chamada de cada chave que rodou. */
  readonly owners = new Map<string, IdempotencyOwner | undefined>();

  async once(key: string, action: () => Promise<void>, owner?: IdempotencyOwner): Promise<boolean> {
    const running = this.keys.get(key);
    if (running) {
      await running;
      return false;
    }
    const run = action();
    this.keys.set(key, run);
    this.owners.set(key, owner);
    try {
      await run;
      return true;
    } catch (error) {
      this.keys.delete(key);
      this.owners.delete(key);
      throw error;
    }
  }
}
