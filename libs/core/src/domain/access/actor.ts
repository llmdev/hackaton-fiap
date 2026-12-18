/**
 * Quem está agindo num caso de uso. O adaptador de autenticação (Better Auth, ADR-0017)
 * converte a sessão num Actor; o core não conhece a sessão.
 */
export type ActorRole = 'responsavel' | 'crianca';

export interface Actor {
  readonly role: ActorRole;
  readonly id: string;
  readonly familyId: string;
}
