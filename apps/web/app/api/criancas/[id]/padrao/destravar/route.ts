// Destravar na hora o login por padrão pausado (ADR-0017, regra 6). Só Responsável.
import { getServer } from '@/server/app-server';
import { unlockPatternResponse } from '@/server/http/access';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  return unlockPatternResponse(getServer(), request, id);
}
