// Ligar ou desligar "Entrar sem desenho" (ADR-0017, regra 7). Só Responsável.
import { getServer } from '@/server/app-server';
import { setSignInWithoutPatternResponse } from '@/server/http/access';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  return setSignInWithoutPatternResponse(getServer(), request, id);
}
