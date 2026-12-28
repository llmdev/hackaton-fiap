// API do "Meu dia" e do "Eu escolho", usada pelo mobile na sessão da Criança (ADR-0031). Os Route Handlers
// em app/api/eu só chamam estas funções. Sessão e aparelho vinculado são conferidos pelo withActor
// (findSessionActor, ADR-0030); quem não é Criança recebe 403 `access.child-only` do core.
import { chooseMyTaskSchema, myDayResponseSchema, reorderMyTaskSchema, type MyDayResponse } from '@rotininha/contracts';
import type { ChildDay } from '@rotininha/core';
import type { Server } from '../composition.ts';
import { NO_STORE, parseBody, withActor } from './route-kit.ts';

type MyDayServer = Pick<Server, 'myDay'> & { accounts: Pick<Server['accounts'], 'findSessionActor'> };

function dayResponse(day: ChildDay): Response {
  const body: MyDayResponse = myDayResponseSchema.parse(day);
  return Response.json(body, { headers: NO_STORE });
}

/** GET /api/eu/dia: o dia de hoje da Criança da sessão. */
export async function myDayResponse(server: MyDayServer, request: Request): Promise<Response> {
  return withActor(server, request, async (actor) => dayResponse(await server.myDay.get(actor)));
}

/** POST /api/eu/escolhas/:id: escolhe uma das Tarefas oferecidas e devolve o dia atualizado. */
export async function chooseMyTaskResponse(server: MyDayServer, request: Request, choiceId: string): Promise<Response> {
  return withActor(server, request, async (actor) => {
    const input = await parseBody(request, chooseMyTaskSchema);
    if (input instanceof Response) return input;
    return dayResponse(await server.myDay.choose(actor, { choiceId, taskId: input.taskId }));
  });
}

/** POST /api/eu/ordem: sobe ou desce uma Tarefa no período e devolve o dia atualizado. */
export async function reorderMyTaskResponse(server: MyDayServer, request: Request): Promise<Response> {
  return withActor(server, request, async (actor) => {
    const input = await parseBody(request, reorderMyTaskSchema);
    if (input instanceof Response) return input;
    return dayResponse(await server.myDay.reorder(actor, input));
  });
}
