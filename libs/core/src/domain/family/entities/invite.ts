import { DomainError } from '../../shared/domain-error.ts';

/** Símbolos do código: sem O, 0, I, 1 e L, que se confundem ao ditar ou copiar. */
export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 6;
export const INVITE_VALIDITY_MS = 7 * 24 * 60 * 60 * 1000;

const CODE_PATTERN = new RegExp(`^[${INVITE_CODE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`);

/** Convite: código de 6 caracteres, válido por 7 dias e de uso único (spec 002). */
export interface Invite {
  readonly code: string;
  readonly familyId: string;
  readonly createdBy: string;
  readonly createdAt: Date;
  readonly usedAt: Date | null;
  readonly usedBy: string | null;
}

export function isValidInviteCode(code: string): boolean {
  return CODE_PATTERN.test(code);
}

/** Normaliza o que a pessoa digitou (espaços e minúsculas) antes de procurar o Convite. */
export function normalizeInviteCode(code: string): string {
  return code.trim().toUpperCase();
}

export function createInvite(input: {
  readonly code: string;
  readonly familyId: string;
  readonly createdBy: string;
  readonly now: Date;
}): Invite {
  if (!isValidInviteCode(input.code)) {
    throw new DomainError('invite.invalid-code', 'O código do convite precisa ter 6 caracteres válidos.');
  }
  return {
    code: input.code,
    familyId: input.familyId,
    createdBy: input.createdBy,
    createdAt: input.now,
    usedAt: null,
    usedBy: null,
  };
}

export function inviteExpiresAt(invite: Invite): Date {
  return new Date(invite.createdAt.getTime() + INVITE_VALIDITY_MS);
}

export function isInviteExpired(invite: Invite, now: Date): boolean {
  return now.getTime() >= inviteExpiresAt(invite).getTime();
}

/** Confere se o Convite ainda pode ser usado: recusa já usado (`invite.already-used`) e expirado (`invite.expired`). */
export function assertInviteUsable(invite: Invite, now: Date): void {
  if (invite.usedAt !== null) {
    throw new DomainError('invite.already-used', 'Este convite já foi usado.');
  }
  if (isInviteExpired(invite, now)) {
    throw new DomainError('invite.expired', 'Este convite expirou. Peça um novo.');
  }
}

/** Usa o Convite, com as mesmas recusas de `assertInviteUsable`. */
export function useInvite(invite: Invite, usedBy: string, now: Date): Invite {
  assertInviteUsable(invite, now);
  return { ...invite, usedAt: now, usedBy };
}
