// API do acesso da Criança, usada pelo mobile (ADR-0017, ADR-0028). Os Route Handlers em app/api só
// chamam estas funções: aqui se lê a sessão, valida o corpo com os contracts e traduz erros em problem+json.
import {
  DEVICE_TOKEN_HEADER,
  deviceChildrenResponseSchema,
  linkDeviceResponseSchema,
  setPatternSchema,
  setSignInWithoutPatternSchema,
} from '@rotininha/contracts';
import { DomainError, type Actor } from '@rotininha/core';
import type { Server } from '../composition.ts';
import { problemResponse, unauthenticated } from './problem.ts';

type AccessServer = Pick<Server, 'access'> & { accounts: Pick<Server['accounts'], 'findSessionActor'> };

/** POST /api/aparelhos: o Responsável logado vincula o aparelho. O token só aparece nesta resposta. */
export async function linkDeviceResponse(server: AccessServer, request: Request): Promise<Response> {
  return withActor(server, request, async (actor) => {
    const { device, token } = await server.access.linkDevice(actor);
    const body = linkDeviceResponseSchema.parse({ token, deviceId: device.id, familyId: device.familyId, linkedAt: device.linkedAt.toISOString() });
    return Response.json(body, { status: 201, headers: NO_STORE });
  });
}

/** DELETE /api/aparelhos: desvincula o aparelho do token enviado no cabeçalho. */
export async function unlinkDeviceResponse(server: AccessServer, request: Request): Promise<Response> {
  return withActor(server, request, async (actor) => {
    await server.access.unlinkDevice(actor, deviceToken(request));
    return new Response(null, { status: 204 });
  });
}

/** GET /api/aparelho/criancas: quem pode entrar no aparelho vinculado. Não exige sessão, só o token. */
export async function deviceChildrenResponse(server: AccessServer, request: Request): Promise<Response> {
  return withDomainErrors(async () => {
    const children = await server.access.deviceChildren(deviceToken(request));
    const body = deviceChildrenResponseSchema.parse({
      children: children.map((child) => ({ ...child, lockedUntil: child.lockedUntil?.toISOString() ?? null })),
    });
    return Response.json(body, { headers: NO_STORE });
  });
}

/** PUT /api/criancas/:id/padrao: cadastra ou redefine o Padrão de desenho. */
export async function setPatternResponse(server: AccessServer, request: Request, childId: string): Promise<Response> {
  return withActor(server, request, async (actor) => {
    const input = await parseBody(request, setPatternSchema);
    if (input instanceof Response) return input;
    await server.access.setPattern(actor, childId, input.pattern);
    return new Response(null, { status: 204 });
  });
}

/** POST /api/criancas/:id/padrao/destravar: tira a pausa do login por padrão na hora. */
export async function unlockPatternResponse(server: AccessServer, request: Request, childId: string): Promise<Response> {
  return withActor(server, request, async (actor) => {
    await server.access.unlock(actor, childId);
    return new Response(null, { status: 204 });
  });
}

/** PUT /api/criancas/:id/entrar-sem-desenho: liga ou desliga a preferência. */
export async function setSignInWithoutPatternResponse(server: AccessServer, request: Request, childId: string): Promise<Response> {
  return withActor(server, request, async (actor) => {
    const input = await parseBody(request, setSignInWithoutPatternSchema);
    if (input instanceof Response) return input;
    await server.access.setSignInWithoutPattern(actor, childId, input.enabled);
    return new Response(null, { status: 204 });
  });
}

const NO_STORE = { 'cache-control': 'no-store' };

function deviceToken(request: Request): string {
  return request.headers.get(DEVICE_TOKEN_HEADER) ?? '';
}

async function withActor(server: AccessServer, request: Request, handle: (actor: Actor) => Promise<Response>): Promise<Response> {
  const actor = await server.accounts.findSessionActor(request.headers);
  if (!actor) return unauthenticated();
  return withDomainErrors(() => handle(actor));
}

/** Regras do core viram problem+json com o código estável e o texto do próprio core (ADR-0021). */
async function withDomainErrors(handle: () => Promise<Response>): Promise<Response> {
  try {
    return await handle();
  } catch (error) {
    if (error instanceof DomainError) {
      const status = statusOf(error.code);
      return problemResponse({ status, title: TITLES[status] ?? 'Não deu certo', detail: error.message, code: error.code });
    }
    throw error;
  }
}

function statusOf(code: string): number {
  if (code === 'child.not-in-family') return 404;
  if (code.startsWith('access.') || code === 'device.not-linked') return 403;
  return 422;
}

const TITLES: Record<number, string> = { 403: 'Sem permissão', 404: 'Não encontrado', 422: 'Pedido recusado' };

/** O que este arquivo usa de um schema do contracts, sem depender do Zod aqui. */
interface BodySchema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: { issues: readonly { message: string }[] } };
}

async function parseBody<T>(request: Request, schema: BodySchema<T>): Promise<T | Response> {
  const json: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (parsed.success) return parsed.data;
  return problemResponse({
    status: 422,
    title: 'Pedido recusado',
    detail: parsed.error.issues[0]?.message ?? 'Confira os dados enviados.',
    code: 'request.invalid',
  });
}
