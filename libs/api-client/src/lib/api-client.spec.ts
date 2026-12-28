import { ApiError, createApiClient } from './api-client.ts';

const jsonResponse = (body: unknown, status = 200, contentType = 'application/json') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': contentType } });

describe('createApiClient', () => {
  it('chama /api/health e valida a resposta com o contrato', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ status: 'ok', timestamp: '2026-12-10T12:00:00.000Z' }));
    const client = createApiClient({ baseUrl: 'https://api.test/', fetch: fetchMock });

    await expect(client.health()).resolves.toEqual({ status: 'ok', timestamp: '2026-12-10T12:00:00.000Z' });
    expect(fetchMock).toHaveBeenCalledWith('https://api.test/api/health', expect.anything());
  });

  it('lança ApiError quando a API responde com erro', async () => {
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => jsonResponse({}, 503) });
    const error = await client.health().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503, code: null, problem: null });
  });

  it('rejeita resposta fora do contrato', async () => {
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => jsonResponse({ status: 'ok' }) });
    await expect(client.health()).rejects.toThrow();
  });

  it('erro em problem+json traz o código estável e a mensagem do servidor', async () => {
    const problem = { type: 'about:blank', title: 'Sem permissão', status: 403, detail: 'Este aparelho não está vinculado.', code: 'device.not-linked' };
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => jsonResponse(problem, 403, 'application/problem+json') });
    const error = await client.deviceChildren().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, code: 'device.not-linked', message: 'Este aparelho não está vinculado.', problem });
  });

  it('manda os cabeçalhos lidos na hora (cookie e token do aparelho) e o corpo em JSON', async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => new Response(null, { status: 204 }));
    let token = 'tok-1';
    const client = createApiClient({
      baseUrl: 'https://api.test',
      fetch: fetchMock as unknown as typeof fetch,
      headers: async () => ({ cookie: 'sessao=1', 'x-rotininha-device': token }),
    });

    await client.setChildPattern('lia', [0, 1, 2, 5]);
    token = 'tok-2';
    await client.unlockChildPattern('lia');

    const [firstUrl, first] = fetchMock.mock.calls[0] ?? [];
    expect(firstUrl).toBe('https://api.test/api/criancas/lia/padrao');
    expect(first).toMatchObject({ method: 'PUT', body: JSON.stringify({ pattern: [0, 1, 2, 5] }) });
    expect(first?.headers).toMatchObject({ cookie: 'sessao=1', 'x-rotininha-device': 'tok-1', 'content-type': 'application/json' });
    expect(fetchMock.mock.calls[1]?.[1]?.headers).toMatchObject({ 'x-rotininha-device': 'tok-2' });
  });

  it('vincula, lista e desvincula pelo contrato', async () => {
    const routes: Record<string, Response> = {
      'POST /api/aparelhos': jsonResponse({ token: 't', deviceId: 'd1', familyId: 'f1', linkedAt: '2027-01-10T12:00:00.000Z' }, 201),
      'GET /api/aparelho/criancas': jsonResponse({ children: [] }),
      'DELETE /api/aparelhos': new Response(null, { status: 204 }),
      'PUT /api/criancas/lia/entrar-sem-desenho': new Response(null, { status: 204 }),
      'GET /api/me': jsonResponse({ user: { id: 'lia', name: 'Lia', email: null }, family: { id: 'f1', name: 'Silva', role: 'crianca' } }),
    };
    const fetchMock = async (url: string, init?: RequestInit) => routes[`${init?.method} ${new URL(url).pathname}`] ?? jsonResponse({}, 404);
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: fetchMock as unknown as typeof fetch });

    await expect(client.linkDevice()).resolves.toMatchObject({ token: 't' });
    await expect(client.deviceChildren()).resolves.toEqual({ children: [] });
    await expect(client.unlinkDevice()).resolves.toBeUndefined();
    await expect(client.setSignInWithoutPattern('lia', true)).resolves.toBeUndefined();
    await expect(client.me()).resolves.toMatchObject({ family: { role: 'crianca' } });
  });
});
