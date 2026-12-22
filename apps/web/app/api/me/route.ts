// Quem é a pessoa da sessão e de que Família: Responsável (web e mobile) ou Criança num aparelho vinculado.
import { getServer } from '@/server/app-server';
import { toProfileMeResponse } from '@/server/http/me';
import { unauthenticated } from '@/server/http/problem';

export async function GET(request: Request): Promise<Response> {
  const profile = await getServer().accounts.findSessionProfile(request.headers);
  if (!profile) return unauthenticated();
  return Response.json(toProfileMeResponse(profile));
}
