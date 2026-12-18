import type { Family } from '../../domain/family/family.ts';
import { DomainError } from '../../domain/shared/domain-error.ts';
import type { FamilyRepository } from './ports.ts';

export async function loadFamily(families: FamilyRepository, familyId: string): Promise<Family> {
  const family = await families.findById(familyId);
  if (!family) {
    throw new DomainError('family.not-found', 'Família não encontrada.');
  }
  return family;
}
