// "Eu escolho": a Criança escolhe uma das Tarefas oferecidas numa Escolha dela (ADR-0031).
import { getServer } from '@/server/app-server';
import { chooseMyTaskResponse } from '@/server/http/my-day';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  return chooseMyTaskResponse(getServer(), request, id);
}
