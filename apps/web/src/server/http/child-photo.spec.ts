// @vitest-environment node
import { DomainError, type Actor } from '@rotininha/core';
import { childPhotoResponse } from './child-photo.ts';

const ana: Actor = { role: 'responsavel', id: 'ana', familyId: 'silva' };

function serverWith(readPhoto: () => Promise<{ bytes: Uint8Array; contentType: string } | null>) {
  return { children: { readPhoto } } as unknown as Parameters<typeof childPhotoResponse>[0];
}

describe('GET /api/criancas/:id/foto', () => {
  it('serve a foto com o tipo dela e sem cache compartilhado', async () => {
    const response = await childPhotoResponse(serverWith(async () => ({ bytes: new Uint8Array([1, 2]), contentType: 'image/png' })), ana, 'lia');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toBe('private, max-age=300');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2]));
  });

  it('responde 404 sem foto e para Criança de outra Família, sem distinguir', async () => {
    const none = await childPhotoResponse(serverWith(async () => null), ana, 'lia');
    const other = await childPhotoResponse(
      serverWith(async () => {
        throw new DomainError('child.not-in-family', 'x');
      }),
      ana,
      'davi',
    );
    expect(none.status).toBe(404);
    expect(other.status).toBe(404);
    expect(await other.json()).toMatchObject({ code: 'child.photo-not-found' });
  });

  it('deixa passar falha técnica', async () => {
    await expect(childPhotoResponse(serverWith(() => Promise.reject(new Error('blob fora do ar'))), ana, 'lia')).rejects.toThrow('blob fora do ar');
  });
});
