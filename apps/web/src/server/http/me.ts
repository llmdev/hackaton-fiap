import { meResponseSchema, type MeResponse } from '@rotininha/contracts';
import type { SessionPerson } from '../account/guardian-accounts.ts';

/** Corpo de GET /api/me a partir da pessoa da sessão. */
export function toMeResponse(person: SessionPerson): MeResponse {
  const family = person.membership
    ? { id: person.membership.family.id, name: person.membership.family.name, role: person.membership.actor.role }
    : null;
  return meResponseSchema.parse({ user: person.user, family });
}
