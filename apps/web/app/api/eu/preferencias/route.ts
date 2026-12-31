// Preferências de acessibilidade da Criança da sessão (ADR-0022, ADR-0033). Só a Criança, no app.
import { getServer } from '@/server/app-server';
import { myPreferencesResponse, updateMyPreferencesResponse } from '@/server/http/preferences';

export async function GET(request: Request): Promise<Response> {
  return myPreferencesResponse(getServer(), request);
}

export async function PATCH(request: Request): Promise<Response> {
  return updateMyPreferencesResponse(getServer(), request);
}
