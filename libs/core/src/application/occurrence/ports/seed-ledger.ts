import type { OccurrenceSeedCredit } from '../../../domain/occurrence/entities/occurrence.ts';

/**
 * Livro de Sementes da criança, visto pela Ocorrência: só o crédito por Ocorrência concluída ou confirmada.
 * O saldo, a reserva, o Ajuste e o Brinde ficam com o livro em si (issue #7).
 */
export interface SeedLedger {
  /** Credita as sementes de uma Ocorrência. Chamado uma única vez por Ocorrência. */
  creditOccurrence(credit: OccurrenceSeedCredit): Promise<void>;
}
