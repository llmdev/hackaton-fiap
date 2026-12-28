// Better Auth (ADR-0017): e-mail e senha para Responsáveis, sessão por cookie httpOnly no web e, no
// mobile, pelo plugin @better-auth/expo (token no SecureStore). A Criança entra pelo plugin próprio de
// child-sign-in-plugin.ts (ADR-0028). O core não conhece o Better Auth: guardian-accounts.ts converte a
// sessão em Actor.
import { expo } from '@better-auth/expo';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@rotininha/contracts';
import { betterAuth, type BetterAuthPlugin } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Database } from '../db/client.ts';
import { authSchema } from '../db/schema.ts';
import { childSignInPlugin, type ChildSignInHandlers } from './child-sign-in-plugin.ts';
import type { PasswordResetMailer } from './password-reset-mailer.ts';
import { rejectReservedEmail } from './reserved-email.ts';

/** O link de troca de senha vale 1 hora (protótipo WebLogin). */
export const PASSWORD_RESET_TTL_SECONDS = 60 * 60;

/** Origem do app mobile (scheme do app.json). Em desenvolvimento, o plugin do Expo acrescenta `exp://`. */
export const MOBILE_APP_ORIGIN = 'rotininha://';

export interface AuthConfig {
  /** Endereço público do web, ex.: http://localhost:3000. Base dos links de convite e de troca de senha. */
  readonly baseURL: string;
  readonly secret: string;
  readonly mailer: PasswordResetMailer;
  /** Plugins do ambiente: no Next.js, `nextCookies()` grava o cookie nas Server Actions. */
  readonly plugins?: BetterAuthPlugin[];
}

export function createAuth(db: Database, config: AuthConfig, childSignIn: ChildSignInHandlers) {
  return betterAuth({
    appName: 'Rotininha',
    baseURL: config.baseURL,
    secret: config.secret,
    database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
    trustedOrigins: [MOBILE_APP_ORIGIN],
    // O e-mail sintético da Criança não serve para cadastro, troca de e-mail nem link de senha (ADR-0028).
    hooks: { before: rejectReservedEmail },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      autoSignIn: true,
      resetPasswordTokenExpiresIn: PASSWORD_RESET_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await config.mailer.send({ to: user.email, name: user.name, url });
      },
    },
    plugins: [expo(), childSignInPlugin(childSignIn), ...(config.plugins ?? [])],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const DEV_SECRET = 'rotininha-dev-secret-troque-em-producao-0123456789';

/** Lê BETTER_AUTH_URL e BETTER_AUTH_SECRET (ver apps/web/.env.example). Em produção o segredo é obrigatório. */
export function authEnvFromProcess(env: NodeJS.ProcessEnv = process.env): Pick<AuthConfig, 'baseURL' | 'secret'> {
  const secret = env['BETTER_AUTH_SECRET'];
  if (!secret && env['NODE_ENV'] === 'production') {
    throw new Error('BETTER_AUTH_SECRET não definida. Gere um valor aleatório longo e configure no painel da Vercel.');
  }
  return { baseURL: env['BETTER_AUTH_URL'] ?? 'http://localhost:3000', secret: secret ?? DEV_SECRET };
}
