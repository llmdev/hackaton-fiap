import type { Family } from '../../../domain/family/entities/family.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { FamilyRepository } from '../ports/family-repository.ts';

export async function loadFamily(families: FamilyRepository, familyId: string): Promise<Family> {
  const family = await families.findById(familyId);
  if (!family) {
    throw new DomainError('family.not-found', 'Família não encontrada.');
  }
  return family;
}
