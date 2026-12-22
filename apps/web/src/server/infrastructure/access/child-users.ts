import type { Database } from '../db/client.ts';
import { users } from '../db/schema.ts';

/** Domínio reservado (RFC 2606) do e-mail sintético da Criança: nunca recebe mensagem (ADR-0028). */
export const CHILD_EMAIL_DOMAIN = 'crianca.rotininha.invalid';

export function childEmail(childId: string): string {
  return `${childId}@${CHILD_EMAIL_DOMAIN}`;
}

/**
 * Usuário da Criança no Better Auth (ADR-0028): id igual ao da Criança, nome neutro e e-mail sintético,
 * sem senha (nenhuma linha em accounts). Criado na primeira entrada; o apelido não sai da tabela children.
 */
export function childUsers(db: Database) {
  return {
    async ensure(childId: string): Promise<void> {
      await db.insert(users).values({ id: childId, name: 'Criança', email: childEmail(childId) }).onConflictDoNothing({ target: users.id });
    },
  };
}
