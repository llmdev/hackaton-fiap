import { addGuardian, type Family } from '../../../domain/family/entities/family.ts';
import { isValidInviteCode, normalizeInviteCode, useInvite } from '../../../domain/family/entities/invite.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import { assertHasNoFamily } from './create-family.ts';
import { loadFamily } from './load-family.ts';
import type { AuthenticatedPerson } from './authenticated-person.ts';
import type { FamilyHistoryRepository } from '../ports/family-history-repository.ts';
import type { FamilyRepository } from '../ports/family-repository.ts';
import type { InviteRepository } from '../ports/invite-repository.ts';

export interface AcceptInviteDeps {
  readonly families: FamilyRepository;
  readonly invites: InviteRepository;
  readonly history: FamilyHistoryRepository;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

export interface AcceptInviteCommand {
  readonly person: AuthenticatedPerson;
  readonly code: string;
}

/** Entra na Família pelo Convite, com as mesmas permissões dos outros Responsáveis. */
export async function acceptInviteUseCase(deps: AcceptInviteDeps, command: AcceptInviteCommand): Promise<Family> {
  const code = normalizeInviteCode(command.code);
  const invite = isValidInviteCode(code) ? await deps.invites.findByCode(code) : null;
  if (!invite) {
    throw new DomainError('invite.not-found', 'Convite não encontrado. Confira o código.');
  }
  await assertHasNoFamily(deps.families, command.person.userId);
  const now = deps.clock.now();
  const used = useInvite(invite, command.person.userId, now);
  const family = addGuardian(
    await loadFamily(deps.families, invite.familyId),
    { id: command.person.userId, name: command.person.name },
    now,
  );
  await deps.invites.save(used);
  await deps.families.save(family);
  await deps.history.append({
    id: deps.ids.next(),
    familyId: family.id,
    occurredAt: now,
    action: 'guardian.joined',
    actor: { id: command.person.userId, role: 'responsavel', name: command.person.name.trim() },
    subject: null,
  });
  return family;
}
