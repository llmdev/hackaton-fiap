// pnpm db:migrate — aplica as migrações no banco de DATABASE_URL (apps/web/.env no local; painel da Vercel no deploy).
// Sempre com o driver `pg` (TCP), mesmo com DATABASE_DRIVER=neon: o Neon aceita o protocolo padrão do
// Postgres, e a migração é um processo único no build, sem as restrições do serverless (ADR-0028).
import { databaseConfigFromEnv } from '../client.ts';
import { runMigrations } from '../migrate.ts';

await runMigrations(databaseConfigFromEnv().url);
console.log('Migrações aplicadas.');
