// Foto da Família da sessão (ADR-0018).
import { getServer } from '@/server/app-server';
import { familyPhotoResponse } from '@/server/http/family-photo';
import { unauthenticated } from '@/server/http/problem';

export async function GET(request: Request): Promise<Response> {
  const server = getServer();
  const person = await server.accounts.findSessionPerson(request.headers);
  if (!person?.membership) return unauthenticated();
  return familyPhotoResponse(server, person.membership.actor);
}
