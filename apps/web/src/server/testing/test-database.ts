// Banco dos testes de integração (vitest.integration.config.mts). Só usado em testes.
import type { Clock, IdGenerator, InviteCodeGenerator } from '@rotininha/core';
import type { SQL } from 'drizzle-orm';
import { connectDatabase, type Database, type DatabaseConnection } from '../infrastructure/db/client.ts';
import { users } from '../infrastructure/db/schema.ts';

export function testDatabaseUrl(): string {
  const url = process.env['TEST_DATABASE_URL'];
  if (!url) throw new Error('TEST_DATABASE_URL não definida (ver apps/web/.env.example).');
  return url;
}

export function connectTestDatabase(): DatabaseConnection {
  return connectDatabase({ url: testDatabaseUrl(), driver: 'pg' });
}

/** Relógio que só anda quando o teste manda. */
export function manualClock(start: string): Clock & { advance(ms: number): void } {
  let current = new Date(start).getTime();
  return { now: () => new Date(current), advance: (ms) => (current += ms) };
}

/** Ids previsíveis por prefixo: `id-1`, `id-2`… */
export function sequentialIds(prefix = 'id'): IdGenerator {
  let n = 0;
  return { next: () => `${prefix}-${++n}` };
}

/** Códigos de Convite tirados de uma fila. */
export function queuedCodes(...codes: string[]): InviteCodeGenerator {
  return {
    generate: () => {
      const code = codes.shift();
      if (!code) throw new Error('Fila de códigos de convite vazia no teste.');
      return code;
    },
  };
}

/** Usuários mínimos para os Responsáveis dos testes (guardians.user_id aponta para users.id). */
export async function insertUsers(db: Database, ...ids: string[]): Promise<void> {
  await db.insert(users).values(ids.map((id) => ({ id, name: id, email: `${id}@teste.rotininha` })));
}

/**
 * Linhas de um SQL cru. O tipo `Database` serve aos dois drivers, então `db.execute` devolve `unknown`;
 * nos testes o driver é sempre o `pg`, que devolve `{ rows }`.
 */
export async function selectRows<Row>(db: Database, query: SQL): Promise<Row[]> {
  const result: unknown = await db.execute(query);
  if (typeof result !== 'object' || result === null || !('rows' in result) || !Array.isArray(result.rows)) {
    throw new Error('db.execute devolveu algo sem "rows": os testes de integração esperam o driver pg.');
  }
  const rows: Row[] = result.rows;
  return rows;
}
