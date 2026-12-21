import type { SeedLedger } from '../../application/seeds/ports/seed-ledger.ts';
import { type OccurrenceSeedEntry, type SeedEntry, seedBalance } from '../../domain/seeds/entities/seed-entry.ts';

/** Livro de Sementes em memória. `credits` e `balanceOf` ajudam os testes. */
export class InMemorySeedLedger implements SeedLedger {
  readonly entries: SeedEntry[] = [];

  async add(entry: SeedEntry): Promise<void> {
    if (!this.entries.some((existing) => existing.id === entry.id)) this.entries.push(entry);
  }

  async save(entry: SeedEntry): Promise<void> {
    const index = this.entries.findIndex((existing) => existing.id === entry.id);
    if (index === -1) this.entries.push(entry);
    else this.entries[index] = entry;
  }

  async listByChild(childId: string): Promise<SeedEntry[]> {
    return this.entries.filter((entry) => entry.childId === childId);
  }

  /** Os créditos de Ocorrência, na ordem em que entraram. */
  get credits(): OccurrenceSeedEntry[] {
    return this.entries.filter((entry): entry is OccurrenceSeedEntry => entry.kind === 'occurrence');
  }

  balanceOf(childId: string): number {
    return seedBalance(this.entries.filter((entry) => entry.childId === childId));
  }
}
