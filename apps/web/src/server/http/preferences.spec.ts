// @vitest-environment node
import { DEFAULT_PREFERENCES, DomainError, type Actor } from '@rotininha/core';
import { myPreferencesResponse, updateMyPreferencesResponse } from './preferences.ts';

const lia: Actor = { role: 'crianca', id: 'lia', familyId: 'silva' };
type FakeServer = Parameters<typeof myPreferencesResponse>[0];

function fakeServer(actor: Actor | null, preferences: Partial<FakeServer['preferences']> = {}): FakeServer {
  return { accounts: { findSessionActor: async () => actor }, preferences: preferences as FakeServer['preferences'] };
}

const request = (init: RequestInit = {}) =>
  new Request('http://localhost/api/eu/preferencias', { ...init, headers: { 'content-type': 'application/json' } });

describe('API das preferências da Criança', () => {
  it('GET devolve as preferências da sessão, sem cache', async () => {
    const getMine = vi.fn(async () => ({ childId: 'lia', preferences: { ...DEFAULT_PREFERENCES, palette: 'mar' as const } }));
    const response = await myPreferencesResponse(fakeServer(lia, { getMine }), request());
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ childId: 'lia', preferences: { ...DEFAULT_PREFERENCES, palette: 'mar' } });
    expect(getMine).toHaveBeenCalledWith(lia);
  });

  it('sem sessão responde 401 em problem+json', async () => {
    const response = await myPreferencesResponse(fakeServer(null), request());
    expect(response.status).toBe(401);
    expect(response.headers.get('content-type')).toBe('application/problem+json');
  });

  it('CA-002-12: mudar a fonte é 403 problem+json; mudar a paleta e o som salva', async () => {
    const updateMine = vi.fn(async (_actor: Actor, changes: Record<string, unknown>) => {
      if ('fontSize' in changes) throw new DomainError('access.child-preference-not-allowed', 'Essa preferência só um responsável muda.');
      return { childId: 'lia', preferences: { ...DEFAULT_PREFERENCES, ...changes } };
    });
    const server = fakeServer(lia, { updateMine });

    const refused = await updateMyPreferencesResponse(server, request({ method: 'PATCH', body: JSON.stringify({ fontSize: 4 }) }));
    expect(refused.status).toBe(403);
    expect(refused.headers.get('content-type')).toBe('application/problem+json');
    expect(await refused.json()).toMatchObject({ code: 'access.child-preference-not-allowed' });

    const saved = await updateMyPreferencesResponse(server, request({ method: 'PATCH', body: JSON.stringify({ palette: 'bosque', sound: false }) }));
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({ preferences: { palette: 'bosque', sound: false } });
    expect(updateMine).toHaveBeenLastCalledWith(lia, { palette: 'bosque', sound: false });
  });

  it('corpo com opção que não existe é 422 antes do core', async () => {
    const updateMine = vi.fn();
    const response = await updateMyPreferencesResponse(fakeServer(lia, { updateMine }), request({ method: 'PATCH', body: JSON.stringify({ theme: 'x' }) }));
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: 'request.invalid' });
    expect(updateMine).not.toHaveBeenCalled();
  });

  it('o Responsável na rota da Criança recebe 403 access.child-only', async () => {
    const ana: Actor = { role: 'responsavel', id: 'ana', familyId: 'silva' };
    const getMine = vi.fn(async () => {
      throw new DomainError('access.child-only', 'Só a criança pode fazer esta ação no próprio dia.');
    });
    const response = await myPreferencesResponse(fakeServer(ana, { getMine }), request());
    expect(response.status).toBe(403);
  });
});
