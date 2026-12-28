import { ApiError, createApiClient } from './api-client.ts';

const preferences = {
  fontSize: 3,
  contrast: 'standard',
  colorMode: 'dark',
  palette: 'mar',
  dyslexiaFont: false,
  simpleMode: false,
  reducedMotion: false,
  sound: true,
} as const;

const jsonResponse = (body: unknown, status = 200, contentType = 'application/json') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': contentType } });

describe('preferências da Criança no api-client', () => {
  it('lê as preferências da sessão pelo contrato', async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => jsonResponse({ childId: 'lia', preferences }));
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: fetchMock as unknown as typeof fetch });

    await expect(client.myPreferences()).resolves.toEqual({ childId: 'lia', preferences });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.test/api/eu/preferencias');
  });

  it('troca a paleta com PATCH e devolve o que ficou salvo', async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
      jsonResponse({ childId: 'lia', preferences: { ...preferences, palette: 'bosque' } }),
    );
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: fetchMock as unknown as typeof fetch });

    const saved = await client.updateMyPreferences({ palette: 'bosque' });

    expect(saved.preferences.palette).toBe('bosque');
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'PATCH', body: JSON.stringify({ palette: 'bosque' }) });
  });

  it('CA-002-12: mudar a fonte volta ApiError 403 com o código estável', async () => {
    const problem = { type: 'about:blank', title: 'Sem permissão', status: 403, detail: 'Essa preferência só um responsável muda.', code: 'access.child-preference-not-allowed' };
    const client = createApiClient({ baseUrl: 'https://api.test', fetch: async () => jsonResponse(problem, 403, 'application/problem+json') });

    const error = await client.updateMyPreferences({ fontSize: 4 }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, code: 'access.child-preference-not-allowed' });
  });
});
