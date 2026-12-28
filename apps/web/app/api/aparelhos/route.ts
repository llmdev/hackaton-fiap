// Vincular e desvincular o Aparelho (ADR-0017, regra 4). Só o Responsável logado no próprio aparelho.
import { getServer } from '@/server/app-server';
import { linkDeviceResponse, unlinkDeviceResponse } from '@/server/http/access';

export async function POST(request: Request): Promise<Response> {
  return linkDeviceResponse(getServer(), request);
}

export async function DELETE(request: Request): Promise<Response> {
  return unlinkDeviceResponse(getServer(), request);
}
