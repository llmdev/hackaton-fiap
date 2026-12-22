import { DomainError, type Actor } from '@rotininha/core';
import type { Server } from '../composition.ts';
import { problemResponse } from './problem.ts';

/**
 * GET /api/criancas/:id/foto. A foto sai pela API, que confere a Família de quem pede (ADR-0018):
 * nunca há URL pública. Sem foto, ou de outra Família, a resposta é 404, sem dizer qual dos dois.
 */
export async function childPhotoResponse(server: Pick<Server, 'children'>, actor: Actor, childId: string): Promise<Response> {
  try {
    const photo = await server.children.readPhoto(actor, childId);
    if (!photo) return notFound();
    return new Response(Buffer.from(photo.bytes), {
      headers: {
        'content-type': photo.contentType,
        // Foto de criança: só no navegador de quem pediu, nunca em cache compartilhado.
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
  problemResponse({ status: 404, title: 'Foto não encontrada', detail: 'Esta criança não tem foto.', code: 'child.photo-not-found' });
