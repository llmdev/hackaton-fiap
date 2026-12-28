// "Meu dia" da Criança da sessão (ADR-0031). Exige a sessão da Criança e o aparelho vinculado (ADR-0030).
import { getServer } from '@/server/app-server';
import { myDayResponse } from '@/server/http/my-day';

export async function GET(request: Request): Promise<Response> {
  return myDayResponse(getServer(), request);
}
