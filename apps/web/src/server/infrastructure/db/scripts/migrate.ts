// pnpm db:migrate — aplica as migrações no banco de DATABASE_URL (apps/web/.env).
import { databaseConfigFromEnv } from '../client.ts';
import { runMigrations } from '../migrate.ts';

await runMigrations(databaseConfigFromEnv().url);
console.log('Migrações aplicadas.');
