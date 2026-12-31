import { ApiError, createApiClient } from './api-client.ts';

const day = { date: '2027-01-04', currentPeriod: 'afternoon', items: [], featuredOccurrenceId: null, pendingChoices: [], seedBalance: 3 };
const json = (body: unknown, status = 200, contentType = 'application/json') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': contentType } });

describe('api-client do Meu dia', () => {
  it('lê o dia, escolhe e muda a ordem pelo contrato', async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json(day));
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: fetchMock as unknown as typeof fetch });

    await expect(client.myDay()).resolves.toEqual(day);
    await expect(client.chooseMyTask('c 1', 't1')).resolves.toEqual(day);
    await expect(client.reorderMyTask({ taskId: 't1', direction: 'down' })).resolves.toEqual(day);

    const calls = fetchMock.mock.calls.map(([url, init]) => [init?.method, new URL(url).pathname, init?.body]);
    expect(calls).toEqual([
      ['GET', '/api/eu/dia', undefined],
      ['POST', '/api/eu/escolhas/c%201', JSON.stringify({ taskId: 't1' })],
      ['POST', '/api/eu/ordem', JSON.stringify({ taskId: 't1', direction: 'down' })],
    ]);
  });

  it('CA-001-20: a recusa do servidor chega como ApiError com o código do core', async () => {
    const problem = { type: 'about:blank', title: 'Pedido recusado', status: 422, detail: 'Tarefas com horário ficam fixas na linha do tempo.', code: 'task.reorder-scheduled' };
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => json(problem, 422, 'application/problem+json') });
    const error = await client.reorderMyTask({ taskId: 't1', direction: 'up' }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, code: 'task.reorder-scheduled' });
  });

  it('rejeita resposta fora do contrato', async () => {
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => json({ ...day, seedBalance: -1 }) });
    await expect(client.myDay()).rejects.toThrow();
  });
});
