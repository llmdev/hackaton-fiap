import type { SeedLedger } from '../../application/occurrence/ports/seed-ledger.ts';
import type { OccurrenceSeedCredit } from '../../domain/occurrence/entities/occurrence.ts';

/** Livro de Sementes mínimo para os testes: guarda os créditos e soma o saldo. */
export class InMemorySeedLedger implements SeedLedger {
  readonly credits: OccurrenceSeedCredit[] = [];

  async creditOccurrence(credit: OccurrenceSeedCredit): Promise<void> {
    this.credits.push(credit);
  }

  balanceOf(childId: string): number {
    return this.credits.filter((credit) => credit.childId === childId).reduce((sum, credit) => sum + credit.seeds, 0);
  }
}
