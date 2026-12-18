import type { FamilyRepository } from '../../application/family/ports/family-repository.ts';
import type { Family } from '../../domain/family/entities/family.ts';

export class InMemoryFamilyRepository implements FamilyRepository {
  private readonly families = new Map<string, Family>();

  async findById(familyId: string): Promise<Family | null> {
    return this.families.get(familyId) ?? null;
  }

  async findByGuardianId(guardianId: string): Promise<Family | null> {
    const all = [...this.families.values()];
    return all.find((family) => family.guardians.some((guardian) => guardian.id === guardianId)) ?? null;
  }

  async save(family: Family): Promise<void> {
    this.families.set(family.id, family);
  }
}
