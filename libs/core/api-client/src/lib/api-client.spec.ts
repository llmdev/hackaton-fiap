import { ApiError, createApiClient } from './api-client.ts';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('createApiClient', () => {
  it('chama /api/health e valida a resposta com o contrato', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ status: 'ok', timestamp: '2026-12-10T12:00:00.000Z' }));
    const client = createApiClient({ baseUrl: 'https://api.test/', fetch: fetchMock });

    await expect(client.health()).resolves.toEqual({ status: 'ok', timestamp: '2026-12-10T12:00:00.000Z' });
    expect(fetchMock).toHaveBeenCalledWith('https://api.test/api/health', expect.anything());
  });

  it('lança ApiError quando a API responde com erro', async () => {
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => jsonResponse({}, 503) });
    await expect(client.health()).rejects.toBeInstanceOf(ApiError);
  });

  it('rejeita resposta fora do contrato', async () => {
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => jsonResponse({ status: 'ok' }) });
    await expect(client.health()).rejects.toThrow();
  });
});
