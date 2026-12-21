// Dados fictícios para desenvolvimento e demonstração (ADR-0016). Nenhum dado real.
// As Famílias passam pelos casos de uso do core, como no app; as Crianças entram direto na tabela
// até existir o caso de uso de cadastro (#15).
import type { InviteCodeGenerator } from '@rotininha/core';
import { sql } from 'drizzle-orm';
import { createServer } from '../../composition.ts';
import type { Database } from './client.ts';
import { children } from './schema.ts';

/** Ids fixos dos Responsáveis do seed; os usuários de verdade vêm da autenticação (#14). */
export const SEED_GUARDIANS = {
  ana: { userId: 'seed-ana', name: 'Ana Silva' },
  bruno: { userId: 'seed-bruno', name: 'Bruno Silva' },
  carla: { userId: 'seed-carla', name: 'Carla Souza' },
} as const;

/** Convite aberto da Família Silva, para testar a entrada de um novo Responsável. */
export const SEED_OPEN_INVITE = 'CASA23';

export interface SeedResult {
  readonly silvaFamilyId: string;
  readonly souzaFamilyId: string;
}

/** Apaga todos os dados e recria as duas Famílias de exemplo. */
export async function seedDatabase(db: Database): Promise<SeedResult> {
  await resetDatabase(db);

  const codes = ['BRUN23', SEED_OPEN_INVITE];
  const fixedCodes: InviteCodeGenerator = { generate: () => codes.shift() ?? 'ZZZZ99' };
  const server = createServer(db, { codes: fixedCodes });
  const { ana, bruno, carla } = SEED_GUARDIANS;

  const silva = await server.family.create({ person: ana, name: 'Família Silva' });
  const anaActor = { role: 'responsavel', id: ana.userId, familyId: silva.id } as const;
  const brunoInvite = await server.family.createInvite(anaActor);
  await server.family.acceptInvite({ person: bruno, code: brunoInvite.code });
  await server.family.createInvite(anaActor);

  const souza = await server.family.create({ person: carla, name: 'Família Souza' });

  const now = new Date();
  await db.insert(children).values([
    { id: 'seed-lia', familyId: silva.id, name: 'Lia', createdAt: now },
    { id: 'seed-theo', familyId: silva.id, name: 'Theo', createdAt: now },
    { id: 'seed-davi', familyId: souza.id, name: 'Davi', createdAt: now },
  ]);

  return { silvaFamilyId: silva.id, souzaFamilyId: souza.id };
}

/** Esvazia todas as tabelas do schema. Só para o banco local e o de testes. */
export async function resetDatabase(db: Database): Promise<void> {
  await db.execute(sql`truncate table families, guardians, children, invites, family_history restart identity cascade`);
}
