// Crianças da Família do aparelho vinculado, para a tela "Quem vai entrar?" (ADR-0017).
import { getServer } from '@/server/app-server';
import { deviceChildrenResponse } from '@/server/http/access';

export async function GET(request: Request): Promise<Response> {
  return deviceChildrenResponse(getServer(), request);
}
