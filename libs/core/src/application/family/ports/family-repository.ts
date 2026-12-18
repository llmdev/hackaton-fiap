import type { Family } from '../../../domain/family/entities/family.ts';

export interface FamilyRepository {
  findById(familyId: string): Promise<Family | null>;
  /** Família de que a pessoa é Responsável, se houver (no MVP, no máximo uma). */
  findByGuardianId(guardianId: string): Promise<Family | null>;
  save(family: Family): Promise<void>;
}
