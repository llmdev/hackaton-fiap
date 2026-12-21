import { inviteSchema, type InviteDto } from '@rotininha/contracts';
import { inviteExpiresAt, type Invite } from '@rotininha/core';

/** Link público do Convite: abre a tela de criar conta com o código preenchido. */
export function inviteUrl(baseURL: string, code: string): string {
  return `${baseURL}/convite/${code}`;
}

export function toInviteDto(invite: Invite, baseURL: string): InviteDto {
  return inviteSchema.parse({ code: invite.code, url: inviteUrl(baseURL, invite.code), expiresAt: inviteExpiresAt(invite).toISOString() });
}
