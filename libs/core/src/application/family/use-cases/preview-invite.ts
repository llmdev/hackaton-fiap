import { assertInviteUsable, inviteExpiresAt } from '../../../domain/family/entities/invite.ts';
import type { Clock } from '../../ports/clock.ts';
import { findInviteByTypedCode } from './find-invite.ts';
import { loadFamily } from './load-family.ts';
import type { FamilyRepository } from '../ports/family-repository.ts';
import type { InviteRepository } from '../ports/invite-repository.ts';

export interface PreviewInviteDeps {
  readonly families: FamilyRepository;
  readonly invites: InviteRepository;
  readonly clock: Clock;
}

/** O que quem recebeu o Convite vê antes de criar a conta: para qual Família ele leva e até quando vale. */
export interface InvitePreview {
  readonly code: string;
  readonly familyName: string;
  readonly expiresAt: Date;
}

/**
 * Confere o Convite sem usá-lo, para a tela de criar conta recusar cedo um código inválido.
 * Mesmas recusas de aceitar: `invite.not-found`, `invite.already-used` e `invite.expired`.
 */
export async function previewInviteUseCase(deps: PreviewInviteDeps, typedCode: string): Promise<InvitePreview> {
  const invite = await findInviteByTypedCode(deps.invites, typedCode);
  assertInviteUsable(invite, deps.clock.now());
  const family = await loadFamily(deps.families, invite.familyId);
  return { code: invite.code, familyName: family.name, expiresAt: inviteExpiresAt(invite) };
}
