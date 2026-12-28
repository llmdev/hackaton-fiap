// API das preferências de acessibilidade da Criança, usada pelo mobile (ADR-0022, ADR-0033). O Responsável
// muda as preferências no web, por Server Action; aqui ficam só as rotas da própria Criança (/api/eu).
import { childPreferencesSchema, updatePreferencesSchema } from '@rotininha/contracts';
import type { ChildPreferences } from '@rotininha/core';
import type { Server } from '../composition.ts';
import { NO_STORE, parseBody, withActor } from './route-kit.ts';

type PreferencesServer = Pick<Server, 'preferences'> & { accounts: Pick<Server['accounts'], 'findSessionActor'> };

/** GET /api/eu/preferencias: as preferências da Criança da sessão, para o app aplicar no tema. */
export async function myPreferencesResponse(server: PreferencesServer, request: Request): Promise<Response> {
  return withActor(server, request, async (actor) => toResponse(await server.preferences.getMine(actor)));
}

/**
 * PATCH /api/eu/preferencias: a Criança troca a paleta ou o som. Pedir outra preferência é 403
 * `access.child-preference-not-allowed` (CA-002-12); a resposta traz as preferências já salvas.
 */
export async function updateMyPreferencesResponse(server: PreferencesServer, request: Request): Promise<Response> {
  return withActor(server, request, async (actor) => {
    const input = await parseBody(request, updatePreferencesSchema);
    if (input instanceof Response) return input;
    return toResponse(await server.preferences.updateMine(actor, input));
  });
}

function toResponse(preferences: ChildPreferences): Response {
  return Response.json(childPreferencesSchema.parse(preferences), { headers: NO_STORE });
}
