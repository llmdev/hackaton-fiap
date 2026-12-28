// O e-mail sintético das Crianças (ADR-0030) é do sistema: ninguém cria conta, troca de e-mail nem pede
// link de senha com ele. Sem isto, um cadastro com `<childId>@crianca.rotininha.invalid` ocuparia o e-mail
// antes da Criança entrar (a UNIQUE de users estouraria em childUsers.ensure) e o reset aceitaria o e-mail.
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { CHILD_EMAIL_DOMAIN } from '../access/child-users.ts';

/** Código do erro no corpo do Better Auth; guardian-accounts.ts o traduz para `auth.email-reserved`. */
export const RESERVED_EMAIL_CODE = 'RESERVED_EMAIL';

/** Caminhos do Better Auth que recebem um e-mail escolhido pela pessoa, e o campo do corpo. */
const EMAIL_FIELDS: Record<string, string> = {
  '/sign-up/email': 'email',
  '/request-password-reset': 'email',
  '/change-email': 'newEmail',
};

export function isReservedEmail(email: unknown): boolean {
  return typeof email === 'string' && email.trim().toLowerCase().endsWith(`@${CHILD_EMAIL_DOMAIN}`);
}

/** `hooks.before` do Better Auth: recusa o domínio sintético antes de qualquer gravação. */
export const rejectReservedEmail = createAuthMiddleware(async (ctx) => {
  const field = EMAIL_FIELDS[ctx.path];
  if (!field) return;
  const body: unknown = ctx.body;
  const email = typeof body === 'object' && body !== null ? (body as Record<string, unknown>)[field] : undefined;
  if (isReservedEmail(email)) {
    throw new APIError('BAD_REQUEST', { code: RESERVED_EMAIL_CODE, message: 'Este e-mail é reservado. Use o seu próprio e-mail.' });
  }
});
