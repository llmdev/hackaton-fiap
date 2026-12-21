import { isValidInviteCode, normalizeInviteCode, type Invite } from '../../../domain/family/entities/invite.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { InviteRepository } from '../ports/invite-repository.ts';

/** Procura o Convite pelo que a pessoa digitou; código malformado ou inexistente vira `invite.not-found`. */
export async function findInviteByTypedCode(invites: InviteRepository, typed: string): Promise<Invite> {
  const code = normalizeInviteCode(typed);
  const invite = isValidInviteCode(code) ? await invites.findByCode(code) : null;
  if (!invite) {
    throw new DomainError('invite.not-found', 'Convite não encontrado. Confira o código.');
  }
  return invite;
}
