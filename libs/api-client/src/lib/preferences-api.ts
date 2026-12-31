import { childPreferencesSchema, type ChildPreferencesResponse, type UpdatePreferencesInput } from '@rotininha/contracts';
import type { ApiHttp } from './api-client.ts';

/** Preferências de acessibilidade da Criança da sessão (ADR-0022, ADR-0033). */
export function preferencesApi(http: ApiHttp) {
  const path = '/api/eu/preferencias';
  return {
    /** As preferências para o app aplicar no tema. */
    async myPreferences(): Promise<ChildPreferencesResponse> {
      return childPreferencesSchema.parse(await http.getJson(path));
    },
    /** A Criança troca só a paleta e o som; outra preferência volta 403 `access.child-preference-not-allowed`. */
    async updateMyPreferences(changes: UpdatePreferencesInput): Promise<ChildPreferencesResponse> {
      return childPreferencesSchema.parse(await (await http.request('PATCH', path, changes)).json());
    },
  };
}
