// Conexão com o Postgres (ADR-0016): driver `pg` no local e no CI, serverless do Neon em produção.
// Os repositórios só conhecem o tipo `Database`, comum aos dois drivers.
import { Pool as NeonPool } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';
import { schema } from './schema.ts';

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
export type DatabaseDriver = 'pg' | 'neon';

export interface DatabaseConnection {
  readonly db: Database;
  close(): Promise<void>;
}

export interface DatabaseConfig {
  readonly url: string;
  readonly driver?: DatabaseDriver;
}

export function connectDatabase({ url, driver = 'pg' }: DatabaseConfig): DatabaseConnection {
  if (driver === 'neon') {
    // Pool sobre WebSocket: aceita transações, ao contrário do driver HTTP do Neon.
    const pool = new NeonPool({ connectionString: url });
    return { db: drizzleNeon({ client: pool, schema }), close: () => pool.end() };
  }
  const pool = new pg.Pool({ connectionString: url });
  return { db: drizzlePg({ client: pool, schema }), close: () => pool.end() };
}

/** Lê DATABASE_URL e DATABASE_DRIVER do ambiente (ver apps/web/.env.example). */
export function databaseConfigFromEnv(env: NodeJS.ProcessEnv = process.env): DatabaseConfig {
  const url = env['DATABASE_URL'];
  if (!url) {
    throw new Error('DATABASE_URL não definida. Copie apps/web/.env.example para apps/web/.env e suba o banco com `pnpm db:up`.');
  }
  const driver = env['DATABASE_DRIVER'] ?? 'pg';
  if (driver !== 'pg' && driver !== 'neon') {
    throw new Error(`DATABASE_DRIVER inválido: "${driver}". Use "pg" (local e CI) ou "neon" (produção).`);
  }
  return { url, driver };
}
