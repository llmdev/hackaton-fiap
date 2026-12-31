// @vitest-environment node
import { DomainError, calendarDate, type Actor, type ChildDay } from '@rotininha/core';
import { chooseMyTaskResponse, myDayResponse, reorderMyTaskResponse } from './my-day.ts';

const lia: Actor = { role: 'crianca', id: 'lia', familyId: 'silva' };
type FakeServer = Parameters<typeof myDayResponse>[0];

const day: ChildDay = {
  date: calendarDate('2027-01-04'),
  currentPeriod: 'afternoon',
  items: [
    {
      occurrenceId: 't1@2027-01-04',
      taskId: 't1',
      period: 'afternoon',
      position: 0,
      title: 'Andar de bicicleta',
      icon: 'play',
      skill: 'movement',
      seeds: 2,
      steps: [],
      schedule: null,
      timing: { kind: 'none' },
      status: 'pending',
      late: false,
      canReorder: true,
      reviewComment: null,
    },
  ],
  featuredOccurrenceId: 't1@2027-01-04',
  pendingChoices: [],
  seedBalance: 7,
};

function fakeServer(actor: Actor | null, myDay: Partial<FakeServer['myDay']> = {}): FakeServer {
  return { accounts: { findSessionActor: async () => actor }, myDay: { get: async () => day, ...myDay } as FakeServer['myDay'] };
}

const post = (body: unknown) =>
  new Request('http://localhost/api/eu/x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const refuse = (code: string, message = 'recusado') => async () => {
  throw new DomainError(code, message);
};

describe('API do Meu dia', () => {
  it('devolve o dia da Criança da sessão, sem cache', async () => {
    const response = await myDayResponse(fakeServer(lia), new Request('http://localhost/api/eu/dia'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(day);
  });

  it('sem sessão (ou sem o aparelho vinculado) responde 401 em problem+json', async () => {
    const response = await myDayResponse(fakeServer(null), new Request('http://localhost/api/eu/dia'));
    expect(response.status).toBe(401);
    expect(response.headers.get('content-type')).toBe('application/problem+json');
  });

  it('CA-002-07: a sessão do Responsável recebe 403 access.child-only', async () => {
    const guardian: Actor = { role: 'responsavel', id: 'ana', familyId: 'silva' };
    const response = await myDayResponse(fakeServer(guardian, { get: refuse('access.child-only') }), new Request('http://localhost/api/eu/dia'));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'access.child-only' });
  });

  it('escolher valida o corpo, passa o id da rota e devolve o dia atualizado', async () => {
    const choose = vi.fn(async () => day);
    const server = fakeServer(lia, { choose });
    const invalid = await chooseMyTaskResponse(server, post({}), 'c1');
    expect(invalid.status).toBe(422);
    expect(await invalid.json()).toMatchObject({ code: 'request.invalid' });
    expect(choose).not.toHaveBeenCalled();

    const ok = await chooseMyTaskResponse(server, post({ taskId: 't1' }), 'c1');
    expect(ok.status).toBe(200);
    expect(choose).toHaveBeenCalledWith(lia, { choiceId: 'c1', taskId: 't1' });
    expect(await ok.json()).toMatchObject({ seedBalance: 7 });
  });

  it('CA-002-08 e CA-001-19: Escolha de outra criança é 404; trocar a escolha é 422', async () => {
    const notFound = await chooseMyTaskResponse(fakeServer(lia, { choose: refuse('choice.not-found') }), post({ taskId: 't1' }), 'c9');
    expect(notFound.status).toBe(404);
    const already = await chooseMyTaskResponse(fakeServer(lia, { choose: refuse('choice.already-chosen') }), post({ taskId: 't2' }), 'c1');
    expect(already.status).toBe(422);
  });

  it('CA-001-20: mudar a ordem de Tarefa com horário é 422 com o código do core', async () => {
    const reorder = vi.fn(refuse('task.reorder-scheduled', 'Tarefas com horário ficam fixas na linha do tempo.'));
    const response = await reorderMyTaskResponse(fakeServer(lia, { reorder }), post({ taskId: 't1', direction: 'up' }));
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: 'task.reorder-scheduled', detail: 'Tarefas com horário ficam fixas na linha do tempo.' });
    expect(reorder).toHaveBeenCalledWith(lia, { taskId: 't1', direction: 'up' });

    const invalid = await reorderMyTaskResponse(fakeServer(lia, { reorder }), post({ taskId: 't1', direction: 'left' }));
    expect(invalid.status).toBe(422);
  });
});
