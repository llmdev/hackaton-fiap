// Configuração do drizzle-kit (ADR-0016). `pnpm db:generate` gera uma migração SQL a partir do schema;
// as migrações ficam versionadas em src/server/infrastructure/db/migrations.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/infrastructure/db/schema.ts',
  out: './src/server/infrastructure/db/migrations',
  dbCredentials: { url: process.env['DATABASE_URL'] ?? 'postgres://rotininha:rotininha@localhost:5433/rotininha' },
  strict: true,
});
