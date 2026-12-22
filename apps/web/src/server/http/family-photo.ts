import { DomainError, type Actor } from '@rotininha/core';
import type { Server } from '../composition.ts';
import { problemResponse } from './problem.ts';

/**
 * GET /api/familia/foto. A foto da Família da sessão sai pela API, nunca por URL pública (ADR-0018).
 * Sem foto, a resposta é 404.
 */
export async function familyPhotoResponse(server: Pick<Server, 'family'>, actor: Actor): Promise<Response> {
  try {
    const photo = await server.family.readPhoto(actor);
    if (!photo) return notFound();
    return new Response(Buffer.from(photo.bytes), {
      headers: {
        'content-type': photo.contentType,
        // Foto da Família: só no navegador de quem pediu, nunca em cache compartilhado.
        'cache-control': 'private, max-age=300',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof DomainError) return notFound();
    throw error;
  }
}

const notFound = (): Response =>
  problemResponse({ status: 404, title: 'Foto não encontrada', detail: 'A família não tem foto.', code: 'family.photo-not-found' });
