// "Eu escolho": a Criança sobe ou desce uma Tarefa no período (ADR-0031).
import { getServer } from '@/server/app-server';
import { reorderMyTaskResponse } from '@/server/http/my-day';

export async function POST(request: Request): Promise<Response> {
  return reorderMyTaskResponse(getServer(), request);
}
