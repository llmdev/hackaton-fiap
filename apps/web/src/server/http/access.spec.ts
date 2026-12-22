// @vitest-environment node
import { DomainError, type Actor } from '@rotininha/core';
import {
  deviceChildrenResponse,
  linkDeviceResponse,
  setPatternResponse,
  setSignInWithoutPatternResponse,
  unlinkDeviceResponse,
  unlockPatternResponse,
} from './access.ts';

const ana: Actor = { role: 'responsavel', id: 'ana', familyId: 'silva' };
type FakeServer = Parameters<typeof linkDeviceResponse>[0];

function fakeServer(actor: Actor | null, access: Partial<FakeServer['access']> = {}): FakeServer {
  return { accounts: { findSessionActor: async () => actor }, access: access as FakeServer['access'] };
}

const request = (init: RequestInit & { device?: string } = {}) =>
  new Request('http://localhost/api/x', {
    ...init,
    headers: { 'content-type': 'application/json', ...(init.device ? { 'x-rotininha-device': init.device } : {}) },
  });

describe('API do acesso da Criança', () => {
  it('vincular devolve o token uma vez, sem cache', async () => {
    const server = fakeServer(ana, {
      linkDevice: async () => ({
        device: { id: 'd1', familyId: 'silva', linkedBy: 'ana', linkedAt: new Date('2027-01-10T12:00:00.000Z'), revokedAt: null },
        token: 'segredo',
      }),
    });
    const response = await linkDeviceResponse(server, request({ method: 'POST' }));
    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ token: 'segredo', deviceId: 'd1', familyId: 'silva', linkedAt: '2027-01-10T12:00:00.000Z' });
  });

  it('sem sessão responde 401 em problem+json', async () => {
    const response = await linkDeviceResponse(fakeServer(null), request({ method: 'POST' }));
    expect(response.status).toBe(401);
    expect(response.headers.get('content-type')).toBe('application/problem+json');
  });

  it('desvincular usa o token do cabeçalho', async () => {
    const unlinkDevice = vi.fn(async () => undefined);
    const response = await unlinkDeviceResponse(fakeServer(ana, { unlinkDevice }), request({ method: 'DELETE', device: 'tok' }));
    expect(response.status).toBe(204);
    expect(unlinkDevice).toHaveBeenCalledWith(ana, 'tok');
  });

  it('Crianças do aparelho: datas em ISO; aparelho não vinculado é 403', async () => {
    const lockedUntil = new Date('2027-01-10T12:05:00.000Z');
    const child = { id: 'lia', nickname: 'Lia', avatarTone: 'tarde' as const, hasPhoto: false, hasPattern: true, lockedUntil, signInWithoutPattern: false };
    const ok = await deviceChildrenResponse(fakeServer(null, { deviceChildren: async () => [child] }), request({ device: 'tok' }));
    expect(await ok.json()).toEqual({ children: [{ ...child, lockedUntil: '2027-01-10T12:05:00.000Z' }] });

    const refused = await deviceChildrenResponse(
      fakeServer(null, {
        deviceChildren: async () => {
          throw new DomainError('device.not-linked', 'Este aparelho não está vinculado.');
        },
      }),
      request(),
    );
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ code: 'device.not-linked' });
  });

  it('cadastro do padrão valida o corpo antes do core', async () => {
    const setPattern = vi.fn(async () => undefined);
    const server = fakeServer(ana, { setPattern });
    const invalid = await setPatternResponse(server, request({ method: 'PUT', body: JSON.stringify({ pattern: [0, 1] }) }), 'lia');
    expect(invalid.status).toBe(422);
    expect(await invalid.json()).toMatchObject({ code: 'request.invalid', detail: 'Ligue pelo menos 4 pontos.' });
    expect(setPattern).not.toHaveBeenCalled();

    const saved = await setPatternResponse(server, request({ method: 'PUT', body: JSON.stringify({ pattern: [0, 1, 2, 5] }) }), 'lia');
    expect(saved.status).toBe(204);
    expect(setPattern).toHaveBeenCalledWith(ana, 'lia', [0, 1, 2, 5]);
  });

  it('CA-002-07 e CA-002-08: recusas do core viram 403 e 404', async () => {
    const childOnly = fakeServer(ana, {
      unlock: async () => {
        throw new DomainError('access.child-not-allowed', 'Só um Responsável pode fazer esta ação.');
      },
    });
    expect((await unlockPatternResponse(childOnly, request({ method: 'POST' }), 'lia')).status).toBe(403);

    const otherFamily = fakeServer(ana, {
      setSignInWithoutPattern: async () => {
        throw new DomainError('child.not-in-family', 'Esta criança não faz parte da família.');
      },
    });
    const response = await setSignInWithoutPatternResponse(otherFamily, request({ method: 'PUT', body: JSON.stringify({ enabled: true }) }), 'davi');
    expect(response.status).toBe(404);
  });

  it('deixa passar falha técnica', async () => {
    const server = fakeServer(ana, { unlock: () => Promise.reject(new Error('banco fora do ar')) });
    await expect(unlockPatternResponse(server, request({ method: 'POST' }), 'lia')).rejects.toThrow('banco fora do ar');
  });
});
