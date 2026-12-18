import type { FamilyHistoryEntry } from '../../../domain/family/entities/family-history-entry.ts';

export interface FamilyHistoryRepository {
  append(entry: FamilyHistoryEntry): Promise<void>;
  /** Todas as entradas da Família, em qualquer ordem. */
  listByFamily(familyId: string): Promise<FamilyHistoryEntry[]>;
}
