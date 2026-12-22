import { meResponseSchema, type MeResponse } from '@rotininha/contracts';
import type { SessionPerson, SessionProfile } from '../account/guardian-accounts.ts';

/** Corpo de GET /api/me a partir da pessoa da sessão. */
export function toMeResponse(person: SessionPerson): MeResponse {
  const family = person.membership
    ? { id: person.membership.family.id, name: person.membership.family.name, role: person.membership.actor.role }
    : null;
  return meResponseSchema.parse({ user: person.user, family });
}

/** Corpo de GET /api/me para Responsável ou Criança (ADR-0028: a Criança não tem e-mail). */
export function toProfileMeResponse(profile: SessionProfile): MeResponse {
  if (profile.kind === 'guardian') return toMeResponse(profile.person);
  const { actor, nickname, familyName } = profile.child;
  return meResponseSchema.parse({ user: { id: actor.id, name: nickname, email: null }, family: { id: actor.familyId, name: familyName, role: 'crianca' } });
}
