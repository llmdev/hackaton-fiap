import type { FamilyHistoryRepository } from '../../application/family/ports/family-history-repository.ts';
import type { FamilyHistoryEntry } from '../../domain/family/entities/family-history-entry.ts';

export class InMemoryFamilyHistoryRepository implements FamilyHistoryRepository {
  private readonly entries: FamilyHistoryEntry[] = [];

  async append(entry: FamilyHistoryEntry): Promise<void> {
    this.entries.push(entry);
  }

  async listByFamily(familyId: string): Promise<FamilyHistoryEntry[]> {
    return this.entries.filter((entry) => entry.familyId === familyId);
  }
}
