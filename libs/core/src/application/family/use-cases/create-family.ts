import { createFamily, type Family } from '../../../domain/family/entities/family.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { AuthenticatedPerson } from './authenticated-person.ts';
import type { FamilyHistoryRepository } from '../ports/family-history-repository.ts';
import type { FamilyRepository } from '../ports/family-repository.ts';

export interface CreateFamilyDeps {
  readonly families: FamilyRepository;
  readonly history: FamilyHistoryRepository;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

export interface CreateFamilyCommand {
  readonly person: AuthenticatedPerson;
  readonly name: string;
  readonly photoUrl?: string | null;
}

/** Cria a Família; quem cria é só o primeiro Responsável, sem poderes extras. */
export async function createFamilyUseCase(deps: CreateFamilyDeps, command: CreateFamilyCommand): Promise<Family> {
  await assertHasNoFamily(deps.families, command.person.userId);
  const now = deps.clock.now();
  const family = createFamily({
    id: deps.ids.next(),
    name: command.name,
    photoUrl: command.photoUrl ?? null,
    founder: { id: command.person.userId, name: command.person.name },
    now,
  });
  await deps.families.save(family);
  await deps.history.append({
    id: deps.ids.next(),
    familyId: family.id,
    occurredAt: now,
    action: 'family.created',
    actor: { id: command.person.userId, role: 'responsavel', name: command.person.name.trim() },
    subject: null,
  });
  return family;
}

/** Responsável pertence a uma única Família no MVP. */
export async function assertHasNoFamily(families: FamilyRepository, userId: string): Promise<void> {
  if (await families.findByGuardianId(userId)) {
    throw new DomainError('family.already-member', 'Você já faz parte de uma família.');
  }
}
