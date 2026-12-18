import type { Actor } from '../../domain/access/actor.ts';
import { assertGuardianOfFamily } from '../../domain/access/permissions.ts';
import { findGuardian } from '../../domain/family/family.ts';
import { createInvite, type Invite } from '../../domain/family/invite.ts';
import type { Clock } from '../ports/clock.ts';
import type { IdGenerator } from '../ports/id-generator.ts';
import { loadFamily } from './load-family.ts';
import type { FamilyHistoryRepository, FamilyRepository, InviteCodeGenerator, InviteRepository } from './ports.ts';

export interface CreateInviteDeps {
  readonly families: FamilyRepository;
  readonly invites: InviteRepository;
  readonly history: FamilyHistoryRepository;
  readonly codes: InviteCodeGenerator;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/** Qualquer Responsável cria um Convite para a própria Família. Convites anteriores continuam válidos. */
export async function createInviteUseCase(deps: CreateInviteDeps, actor: Actor): Promise<Invite> {
  assertGuardianOfFamily(actor, actor.familyId);
  const family = await loadFamily(deps.families, actor.familyId);
  const author = findGuardian(family, actor.id);
  const now = deps.clock.now();
  const invite = createInvite({ code: deps.codes.generate(), familyId: family.id, createdBy: actor.id, now });
  await deps.invites.save(invite);
  await deps.history.append({
    id: deps.ids.next(),
    familyId: family.id,
    occurredAt: now,
    action: 'invite.created',
    actor: { id: actor.id, role: actor.role, name: author.name },
    subject: null,
  });
  return invite;
}
