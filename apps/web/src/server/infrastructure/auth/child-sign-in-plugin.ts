// Plugin do Better Auth para a sessão da Criança (ADR-0017, regras 3 a 7; ADR-0030).
// As regras (aparelho vinculado, padrão, pausa por erros, "Entrar sem desenho") ficam nos casos de uso do
// core, que chegam aqui por closure. O plugin só converte o resultado numa sessão do Better Auth: cria o
// usuário da Criança na primeira entrada, cria a sessão pelo internalAdapter e grava o cookie com
// setSessionCookie (no mobile, o @better-auth/expo guarda esse cookie no SecureStore).
import { childSignInSchema, DEVICE_TOKEN_HEADER, patternSignInSchema } from '@rotininha/contracts';
import { DomainError, PatternLockedError, type Actor, type PatternSignInCommand, type SignInWithoutPatternCommand } from '@rotininha/core';
import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint, sessionMiddleware } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';

export interface ChildSignInHandlers {
  signInWithPattern(command: PatternSignInCommand): Promise<Actor>;
  /** "Entrar sem desenho": `guardianUserId` é o Responsável da sessão atual. */
  signInWithoutPattern(guardianUserId: string, command: SignInWithoutPatternCommand): Promise<Actor>;
  /** Garante a linha da Criança em `users` (id = id da Criança, e-mail sintético `.invalid`). */
  ensureChildUser(childId: string): Promise<void>;
}

type ApiStatus = ConstructorParameters<typeof APIError>[0];

/**
 * Como cada erro de regra chega ao app. O código estável vai no corpo; o texto é o do core.
 * Mantenha em sintonia com `statusOf` em http/route-kit.ts, que faz o mesmo para os Route Handlers
 * (lá não há 401/409/429 do login, que só existem aqui).
 */
const STATUS_BY_CODE: Record<string, ApiStatus> = {
  'device.not-linked': 'FORBIDDEN',
  'child.not-in-family': 'NOT_FOUND',
  'pattern.wrong': 'UNAUTHORIZED',
  'pattern.locked': 'TOO_MANY_REQUESTS',
  'pattern.not-set': 'CONFLICT',
  'pattern.required': 'CONFLICT',
  'access.child-not-allowed': 'FORBIDDEN',
  'access.other-family': 'FORBIDDEN',
};

export function childSignInPlugin(handlers: ChildSignInHandlers) {
  return {
    id: 'rotininha-child-sign-in',
    endpoints: {
      signInPattern: createAuthEndpoint(
        '/sign-in/pattern',
        { method: 'POST', body: patternSignInSchema, requireHeaders: true },
        async (ctx) => {
          const deviceToken = ctx.headers.get(DEVICE_TOKEN_HEADER) ?? '';
          const actor = await asApiError(() => handlers.signInWithPattern({ deviceToken, ...ctx.body }));
          return createChildSession(ctx, handlers, actor);
        },
      ),
      signInChild: createAuthEndpoint(
        '/sign-in/child',
        { method: 'POST', body: childSignInSchema, requireHeaders: true, use: [sessionMiddleware] },
        async (ctx) => {
          const deviceToken = ctx.headers.get(DEVICE_TOKEN_HEADER) ?? '';
          const guardian = ctx.context.session;
          const actor = await asApiError(() => handlers.signInWithoutPattern(guardian.user.id, { deviceToken, childId: ctx.body.childId }));
          // O aparelho guarda só a sessão da Criança, nunca a do Responsável (ADR-0017, regra 7).
          await ctx.context.internalAdapter.deleteSession(guardian.session.token);
          return createChildSession(ctx, handlers, actor);
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}

type EndpointContext = Parameters<typeof setSessionCookie>[0];

async function createChildSession(ctx: EndpointContext, handlers: ChildSignInHandlers, actor: Actor) {
  await handlers.ensureChildUser(actor.id);
  const user = await ctx.context.internalAdapter.findUserById(actor.id);
  if (!user) throw new APIError('INTERNAL_SERVER_ERROR', { code: 'auth.failed', message: 'Não deu para entrar agora.' });
  const session = await ctx.context.internalAdapter.createSession(user.id);
  await setSessionCookie(ctx, { session, user });
  return ctx.json({ token: session.token, user: { id: user.id, role: actor.role, familyId: actor.familyId } });
}

async function asApiError<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof PatternLockedError) {
      throw new APIError('TOO_MANY_REQUESTS', { code: error.code, message: error.message, lockedUntil: error.lockedUntil.toISOString() });
    }
    if (error instanceof DomainError) {
      throw new APIError(STATUS_BY_CODE[error.code] ?? 'BAD_REQUEST', { code: error.code, message: error.message });
    }
    throw error;
  }
}
