// Cadastrar ou redefinir o Padrão de desenho de uma Criança (ADR-0017, regra 6). Só Responsável.
import { getServer } from '@/server/app-server';
import { setPatternResponse } from '@/server/http/access';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  return setPatternResponse(getServer(), request, id);
}
