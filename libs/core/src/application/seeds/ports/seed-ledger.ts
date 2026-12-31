import type { SeedEntry } from '../../../domain/seeds/entities/seed-entry.ts';

/**
 * Livro de Sementes das crianças: créditos de Ocorrência, Ajustes e Brindes. O saldo é a soma do livro.
 *
 * O adaptador grava cada linha na mesma transação da ação que a gerou (ver `IdempotencyStore`) e, para o
 * saldo nunca ficar negativo com dois débitos simultâneos, serializa as escritas de uma mesma criança
 * (por exemplo, com `SELECT … FOR NO KEY UPDATE` na linha da criança).
 */
export interface SeedLedger {
  /** Grava a linha só se ainda não existe uma com o mesmo id (o crédito de uma Ocorrência entra uma vez). */
  add(entry: SeedEntry): Promise<void>;
  /** Substitui uma linha já gravada (só o aviso visto do Brinde muda). */
  save(entry: SeedEntry): Promise<void>;
  listByChild(childId: string): Promise<SeedEntry[]>;
}
