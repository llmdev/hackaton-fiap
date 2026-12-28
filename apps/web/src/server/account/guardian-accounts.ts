// Conta do Responsável: junta o Better Auth (quem é a pessoa) e os casos de uso de Família do core
// (de que Família ela é). Route Handlers e Server Actions usam só isto; nunca o Better Auth direto.
import {
  DomainError,
  acceptInviteUseCase,
  findChildActorUseCase,
  findGuardianMembershipUseCase,
  previewInviteUseCase,
  type AcceptInviteDeps,
  type AccessDeps,
  type Actor,
  type GuardianMembership,
} from '@rotininha/core';
import { DEVICE_TOKEN_HEADER, type RequestPasswordResetInput, type ResetPasswordInput, type SignInInput, type SignUpInput } from '@rotininha/contracts';
import { isAPIError } from 'better-auth/api';
import { CHILD_EMAIL_DOMAIN } from '../infrastructure/access/child-users.ts';
import type { Auth } from '../infrastructure/auth/create-auth.ts';

/** Erro de conta com código estável e mensagem na voz do design system (ADR-0021). */
export class AccountError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AccountError';
    this.code = code;
  }
}

/** Pessoa da sessão. `membership` é nulo enquanto ela não cria nem entra numa Família. */
export interface SessionPerson {
  readonly user: { readonly id: string; readonly name: string; readonly email: string };
  readonly membership: GuardianMembership | null;
}

/** Criança da sessão (ADR-0030): só vale junto com um Aparelho vinculado da Família dela. */
export interface SessionChild {
  readonly actor: Actor;
  readonly nickname: string;
  readonly familyName: string;
}

/** Quem está na sessão: Responsável (com ou sem Família) ou Criança. */
export type SessionProfile = { readonly kind: 'guardian'; readonly person: SessionPerson } | { readonly kind: 'child'; readonly child: SessionChild };

export type AccountPorts = AcceptInviteDeps & Pick<AccessDeps, 'devices' | 'credentials' | 'children'>;

export interface SignUpResult {
  readonly userId: string;
  /** Verdadeiro quando a conta entrou numa Família pelo Convite. */
  readonly joinedFamily: boolean;
}

export function createGuardianAccounts(auth: Auth, ports: AccountPorts) {
  async function signUp(input: SignUpInput, headers: Headers): Promise<SignUpResult> {
    // Confere o Convite antes de criar a conta: código errado não deixa conta órfã para trás.
    if (input.inviteCode) await previewInviteUseCase(ports, input.inviteCode);
    const { user } = await callAuth(() =>
      auth.api.signUpEmail({ body: { name: input.name, email: input.email, password: input.password }, headers }),
    );
    if (!input.inviteCode) return { userId: user.id, joinedFamily: false };
    try {
      await acceptInviteUseCase(ports, { person: { userId: user.id, name: user.name }, code: input.inviteCode });
    } catch (error) {
      // Corrida rara: o Convite foi usado entre a conferência e o aceite. A conta fica, sem Família.
      if (error instanceof DomainError) return { userId: user.id, joinedFamily: false };
      throw error;
    }
    return { userId: user.id, joinedFamily: true };
  }

  async function signIn(input: SignInInput, headers: Headers): Promise<void> {
    await callAuth(() => auth.api.signInEmail({ body: { email: input.email, password: input.password }, headers }));
  }

  async function signOut(headers: Headers): Promise<void> {
    await callAuth(() => auth.api.signOut({ headers }));
  }

  /** Sempre responde igual, exista a conta ou não, para não revelar quem tem cadastro. */
  async function requestPasswordReset(input: RequestPasswordResetInput, redirectTo: string): Promise<void> {
    await callAuth(() => auth.api.requestPasswordReset({ body: { email: input.email, redirectTo } }));
  }

  async function resetPassword(input: ResetPasswordInput): Promise<void> {
    await callAuth(() => auth.api.resetPassword({ body: { token: input.token, newPassword: input.password } }));
  }

  /** Converte a sessão do Better Auth em Responsável ou Criança (ADR-0017, regra 9). */
  async function findSessionProfile(headers: Headers): Promise<SessionProfile | null> {
    const session = await auth.api.getSession({ headers });
    if (!session) return null;
    const { id, name, email } = session.user;
    if (email.endsWith(`@${CHILD_EMAIL_DOMAIN}`) && (await ports.credentials.findFamilyOfChild(id))) {
      const child = await findSessionChild(id, headers);
      return child ? { kind: 'child', child } : null;
    }
    return { kind: 'guardian', person: { user: { id, name, email }, membership: await findGuardianMembershipUseCase(ports, id) } };
  }

  async function findSessionChild(childId: string, headers: Headers): Promise<SessionChild | null> {
    const actor = await findChildActorUseCase(ports, childId, headers.get(DEVICE_TOKEN_HEADER));
    if (!actor) return null;
    const [child, family] = await Promise.all([ports.children.findById(actor.familyId, actor.id), ports.families.findById(actor.familyId)]);
    if (!child || !family) return null;
    return { actor, nickname: child.nickname, familyName: family.name };
  }

  /**
   * Pessoa da sessão, só para Responsáveis: a sessão de uma Criança nunca abre a área do Responsável
   * nem as telas de conta do web.
   */
  async function findSessionPerson(headers: Headers): Promise<SessionPerson | null> {
    const profile = await findSessionProfile(headers);
    return profile?.kind === 'guardian' ? profile.person : null;
  }

  /** Actor da sessão (Responsável com Família ou Criança num aparelho vinculado), para a API do mobile. */
  async function findSessionActor(headers: Headers): Promise<Actor | null> {
    const profile = await findSessionProfile(headers);
    if (!profile) return null;
    return profile.kind === 'child' ? profile.child.actor : (profile.person.membership?.actor ?? null);
  }

  return { signUp, signIn, signOut, requestPasswordReset, resetPassword, findSessionProfile, findSessionPerson, findSessionActor };
}

export type GuardianAccounts = ReturnType<typeof createGuardianAccounts>;

const AUTH_MESSAGES: Record<string, { code: string; message: string }> = {
  INVALID_EMAIL_OR_PASSWORD: { code: 'auth.invalid-credentials', message: 'E-mail ou senha não conferem. Confira e tente de novo.' },
  USER_ALREADY_EXISTS: { code: 'auth.email-taken', message: 'Já existe uma conta com este e-mail. Entre ou troque a senha.' },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: { code: 'auth.email-taken', message: 'Já existe uma conta com este e-mail. Entre ou troque a senha.' },
  INVALID_TOKEN: { code: 'auth.invalid-token', message: 'Este link de troca de senha expirou ou já foi usado. Peça um novo.' },
  PASSWORD_TOO_SHORT: { code: 'auth.password-too-short', message: 'A senha precisa de pelo menos 8 caracteres.' },
  PASSWORD_TOO_LONG: { code: 'auth.password-too-long', message: 'A senha pode ter até 128 caracteres.' },
  // Domínio sintético da Criança, recusado em infrastructure/auth/reserved-email.ts (ADR-0030).
  RESERVED_EMAIL: { code: 'auth.email-reserved', message: 'Este e-mail é reservado. Use o seu próprio e-mail.' },
};

/** Traduz os erros do Better Auth para AccountError; o resto segue adiante. */
async function callAuth<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (isAPIError(error)) {
      const known = AUTH_MESSAGES[String(error.body?.code ?? '')];
      if (known) throw new AccountError(known.code, known.message);
      throw new AccountError('auth.failed', 'Não deu para concluir agora. Tente de novo em instantes.');
    }
    throw error;
  }
}
