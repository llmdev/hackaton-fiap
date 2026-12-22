// @vitest-environment node
import { DomainError, type Actor } from '@rotininha/core';
import { familyPhotoResponse } from './family-photo.ts';

const ana: Actor = { role: 'responsavel', id: 'ana', familyId: 'silva' };

function serverWith(readPhoto: () => Promise<{ bytes: Uint8Array; contentType: string } | null>) {
  return { family: { readPhoto } } as unknown as Parameters<typeof familyPhotoResponse>[0];
}

describe('GET /api/familia/foto', () => {
  it('serve a foto com o tipo dela e sem cache compartilhado', async () => {
    const response = await familyPhotoResponse(serverWith(async () => ({ bytes: new Uint8Array([1, 2]), contentType: 'image/webp' })), ana);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/webp');
    expect(response.headers.get('cache-control')).toBe('private, max-age=300');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2]));
  });

  it('responde 404 sem foto e quando o core recusa', async () => {
    const none = await familyPhotoResponse(serverWith(async () => null), ana);
    const refused = await familyPhotoResponse(
      serverWith(async () => {
        throw new DomainError('family.not-found', 'x');
      }),
      ana,
    );
    expect(none.status).toBe(404);
    expect(refused.status).toBe(404);
    expect(await refused.json()).toMatchObject({ code: 'family.photo-not-found' });
  });

  it('deixa passar falha técnica', async () => {
    await expect(familyPhotoResponse(serverWith(() => Promise.reject(new Error('blob fora do ar'))), ana)).rejects.toThrow('blob fora do ar');
  });
});
