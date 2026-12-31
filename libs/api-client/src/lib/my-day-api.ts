import { myDayResponseSchema, type MyDayResponse, type ReorderMyTaskInput } from '@rotininha/contracts';
import type { ApiHttp } from './api-client.ts';

/** "Meu dia" e "Eu escolho" (ADR-0031), na sessão da Criança. As ações devolvem o dia já atualizado. */
export function myDayApi(http: ApiHttp) {
  const day = async (response: Response): Promise<MyDayResponse> => myDayResponseSchema.parse(await response.json());
  return {
    async myDay(): Promise<MyDayResponse> {
      return myDayResponseSchema.parse(await http.getJson('/api/eu/dia'));
    },
    async chooseMyTask(choiceId: string, taskId: string): Promise<MyDayResponse> {
      return day(await http.request('POST', `/api/eu/escolhas/${encodeURIComponent(choiceId)}`, { taskId }));
    },
    async reorderMyTask(input: ReorderMyTaskInput): Promise<MyDayResponse> {
      return day(await http.request('POST', '/api/eu/ordem', input));
    },
  };
}
