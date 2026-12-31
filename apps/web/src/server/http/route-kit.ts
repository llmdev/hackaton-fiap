// Auxiliares dos Route Handlers da API HTTP (ADR-0021): sessão, corpo validado pelos contracts e regras do
// core traduzidas em problem+json. Cada contexto (acesso, Meu dia, preferências…) monta as suas funções
// de resposta com estes blocos, em vez de repetir try/catch e mapeamento de status.
import { DomainError, MinimumTimeNotReachedError, type Actor } from '@rotininha/core';
import { problemResponse, unauthenticated } from './problem.ts';

/** Respostas com dados da Família ou segredos não ficam em cache. */
export const NO_STORE = { 'cache-control': 'no-store' } as const;

/** O que o route-kit precisa do servidor para achar quem está na sessão. */
export interface ActorSource {
  accounts: { findSessionActor(headers: Headers): Promise<Actor | null> };
}

/** Exige uma sessão (Responsável ou Criança): sem ela, 401; com ela, roda `handle` dentro de withDomainErrors. */
export async function withActor(server: ActorSource, request: Request, handle: (actor: Actor) => Promise<Response>): Promise<Response> {
  const actor = await server.accounts.findSessionActor(request.headers);
  if (!actor) return unauthenticated();
  return withDomainErrors(() => handle(actor));
}

/** Regras do core viram problem+json com o código estável e o texto do próprio core (ADR-0021). */
export async function withDomainErrors(handle: () => Promise<Response>): Promise<Response> {
  try {
    return await handle();
  } catch (error) {
    if (error instanceof DomainError) {
      const status = statusOf(error.code);
      // Extensões do problem+json que a tela usa sem ler o texto (CA-001-22: quanto falta de foco).
      const extensions = error instanceof MinimumTimeNotReachedError ? { remainingSeconds: error.remainingSeconds } : {};
      return problemResponse({ status, title: TITLES[status] ?? 'Não deu certo', detail: error.message, code: error.code, ...extensions });
    }
    throw error;
  }
}

/**
 * Status HTTP de um código de erro do core: `*.not-found` e `child.not-in-family` → 404 (não revela o que é
 * de outra Família); `access.*` e `device.not-linked` → 403; `request.invalid` e o resto → 422.
 * Mantenha em sintonia com `STATUS_BY_CODE` em infrastructure/auth/child-sign-in-plugin.ts, que faz o
 * mesmo para os endpoints de login da Criança no Better Auth.
 */
export function statusOf(code: string): number {
  if (code.endsWith('.not-found') || code === 'child.not-in-family') return 404;
  if (code.startsWith('access.') || code === 'device.not-linked') return 403;
  return 422;
}

const TITLES: Record<number, string> = { 403: 'Sem permissão', 404: 'Não encontrado', 422: 'Pedido recusado' };

/** O que o route-kit usa de um schema do contracts, sem depender do Zod no web. */
export interface BodySchema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: { issues: readonly { message: string }[] } };
}

/** Lê e valida o corpo JSON. Inválido (ou não é JSON) vira um 422 `request.invalid`, devolvido como Response. */
export async function parseBody<T>(request: Request, schema: BodySchema<T>): Promise<T | Response> {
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
