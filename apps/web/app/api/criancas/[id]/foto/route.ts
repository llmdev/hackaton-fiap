// Foto de uma Criança, para quem é da mesma Família (ADR-0018).
import { getServer } from '@/server/app-server';
import { childPhotoResponse } from '@/server/http/child-photo';
import { unauthenticated } from '@/server/http/problem';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const server = getServer();
  const person = await server.accounts.findSessionPerson(request.headers);
  if (!person?.membership) return unauthenticated();
  const { id } = await params;
  return childPhotoResponse(server, person.membership.actor, id);
}
