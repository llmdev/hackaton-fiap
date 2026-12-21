import type { Actor } from '../../../domain/access/entities/actor.ts';
import { findGuardian, type Family, type Guardian } from '../../../domain/family/entities/family.ts';
import type { FamilyRepository } from '../ports/family-repository.ts';

export interface FindGuardianMembershipDeps {
  readonly families: FamilyRepository;
}

/** Quem é a pessoa autenticada na Família: o Actor que os outros casos de uso recebem e os dados para a tela. */
export interface GuardianMembership {
  readonly actor: Actor;
  readonly guardian: Guardian;
  readonly family: Family;
}

/**
 * Converte a pessoa autenticada em Actor de Responsável (ADR-0017). Devolve null para quem ainda não
 * tem Família: a interface leva essa pessoa a criar uma Família ou aceitar um Convite.
 */
export async function findGuardianMembershipUseCase(
  deps: FindGuardianMembershipDeps,
  userId: string,
): Promise<GuardianMembership | null> {
  const family = await deps.families.findByGuardianId(userId);
  if (!family) return null;
  return {
    actor: { role: 'responsavel', id: userId, familyId: family.id },
    guardian: findGuardian(family, userId),
    family,
  };
}
