// Guardas de sessão para o roteador e as Server Actions (rotas protegidas, ADR-0017).
// Quem não entrou vai para /entrar; quem entrou sem Família vai para /criar-familia.
import { DomainError, type GuardianMembership } from '@rotininha/core';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { SessionPerson } from './account/guardian-accounts.ts';
import { getServer } from './app-server.ts';

export const ROUTES = {
  signIn: '/entrar',
  createFamily: '/criar-familia',
  home: '/semana',
} as const;

export interface GuardianSession extends SessionPerson {
  readonly membership: GuardianMembership;
}

/** Pessoa da sessão, lida uma vez por requisição (layout e página compartilham). */
export const getSessionPerson = cache(async (): Promise<SessionPerson | null> => {
  // headers() antes do banco: torna a rota dinâmica, e o build não tenta abrir conexão.
  const requestHeaders = await headers();
  return getServer().accounts.findSessionPerson(requestHeaders);
});

/** Área do Responsável: exige sessão e Família. */
export async function requireGuardian(): Promise<GuardianSession> {
  const person = await getSessionPerson();
  if (!person) redirect(ROUTES.signIn);
  if (!person.membership) redirect(ROUTES.createFamily);
  return { ...person, membership: person.membership };
}

/** Criar Família: exige sessão de quem ainda não tem Família. */
export async function requirePersonWithoutFamily(): Promise<SessionPerson> {
  const person = await getSessionPerson();
  if (!person) redirect(ROUTES.signIn);
  if (person.membership) redirect(ROUTES.home);
  return person;
}

/** Telas de entrar e criar conta: quem já entrou segue para onde deve estar. */
export async function redirectIfSignedIn(): Promise<void> {
  const person = await getSessionPerson();
  if (person) redirect(person.membership ? ROUTES.home : ROUTES.createFamily);
}

export interface InviteFromLink {
  readonly invite: { readonly code: string; readonly familyName: string } | null;
  /** Por que o Convite do link não vale (usado, expirado, inexistente), na voz do design system. */
  readonly problem: string | null;
}

/** Confere o código que veio no link do Convite, para a tela de criar conta. */
export async function checkInviteFromLink(code: string | undefined): Promise<InviteFromLink> {
  if (!code) return { invite: null, problem: null };
  try {
    const { code: normalized, familyName } = await getServer().family.previewInvite(code);
    return { invite: { code: normalized, familyName }, problem: null };
  } catch (error) {
    if (error instanceof DomainError) return { invite: null, problem: error.message };
    throw error;
  }
}
