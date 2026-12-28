// @vitest-environment node
import { DomainError, MinimumTimeNotReachedError, type Actor } from '@rotininha/core';
import { NO_STORE, parseBody, statusOf, withActor, withDomainErrors, type BodySchema } from './route-kit.ts';

const ana: Actor = { role: 'responsavel', id: 'ana', familyId: 'silva' };
const source = (actor: Actor | null) => ({ accounts: { findSessionActor: async () => actor } });
const request = (body?: string) => new Request('http://localhost/api/x', { method: 'POST', ...(body === undefined ? {} : { body }) });

const nameSchema: BodySchema<{ name: string }> = {
  safeParse(value) {
    if (typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string') {
      return { success: true, data: { name: value.name } };
    }
    return { success: false, error: { issues: [{ message: 'Digite o nome.' }] } };
  },
};

describe('route-kit', () => {
  it('statusOf: não encontrado e de outra Família → 404, sem permissão → 403, o resto → 422', () => {
    expect(statusOf('child.not-found')).toBe(404);
    expect(statusOf('task.not-found')).toBe(404);
    expect(statusOf('child.not-in-family')).toBe(404);
    expect(statusOf('access.guardian-only')).toBe(403);
    expect(statusOf('device.not-linked')).toBe(403);
    expect(statusOf('request.invalid')).toBe(422);
    expect(statusOf('pattern.too-short')).toBe(422);
  });

  it('withActor sem sessão responde 401 sem chamar o handler', async () => {
    const handle = vi.fn(async () => new Response(null, { status: 204 }));
    const response = await withActor(source(null), request(), handle);
    expect(response.status).toBe(401);
    expect(handle).not.toHaveBeenCalled();
  });

  it('withActor passa o ator da sessão e traduz erros do core', async () => {
    const ok = await withActor(source(ana), request(), async (actor) => Response.json({ id: actor.id }));
    expect(await ok.json()).toEqual({ id: 'ana' });

    const refused = await withActor(source(ana), request(), async () => {
      throw new DomainError('access.guardian-only', 'Só o responsável pode fazer isso.');
    });
    expect(refused.status).toBe(403);
    expect(refused.headers.get('content-type')).toContain('application/problem+json');
    expect(await refused.json()).toMatchObject({ code: 'access.guardian-only', detail: 'Só o responsável pode fazer isso.', title: 'Sem permissão' });
  });

  it('CA-001-22: withDomainErrors repassa quantos segundos de foco ainda faltam', async () => {
    const refused = await withDomainErrors(async () => {
      throw new MinimumTimeNotReachedError(8 * 60_000 - 500);
    });
    expect(refused.status).toBe(422);
    expect(await refused.json()).toMatchObject({ code: 'occurrence.minimum-time-not-reached', remainingSeconds: 480 });

    const other = await withDomainErrors(async () => {
      throw new DomainError('pattern.too-short', 'Ligue pelo menos 4 pontos.');
    });
    expect(await other.json()).not.toHaveProperty('remainingSeconds');
  });

  it('withDomainErrors deixa passar erros que não são do core', async () => {
    await expect(withDomainErrors(async () => Promise.reject(new Error('banco fora')))).rejects.toThrow('banco fora');
  });

  it('parseBody devolve os dados ou um 422 request.invalid', async () => {
    expect(await parseBody(request('{"name":"Lia"}'), nameSchema)).toEqual({ name: 'Lia' });

    for (const body of ['{}', 'não é json']) {
      const invalid = await parseBody(request(body), nameSchema);
      expect(invalid).toBeInstanceOf(Response);
      if (!(invalid instanceof Response)) return;
      expect(invalid.status).toBe(422);
      expect(await invalid.json()).toMatchObject({ code: 'request.invalid', detail: 'Digite o nome.' });
    }
  });

  it('NO_STORE desliga o cache', () => {
    expect(NO_STORE['cache-control']).toBe('no-store');
  });
});
