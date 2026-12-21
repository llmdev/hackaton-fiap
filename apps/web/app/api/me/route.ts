// Rota protegida de exemplo e base do mobile (#17): quem é a pessoa da sessão e de que Família.
import { getServer } from '@/server/app-server';
import { toMeResponse } from '@/server/http/me';
import { unauthenticated } from '@/server/http/problem';

export async function GET(request: Request): Promise<Response> {
  const person = await getServer().accounts.findSessionPerson(request.headers);
  if (!person) return unauthenticated();
  return Response.json(toMeResponse(person));
}
