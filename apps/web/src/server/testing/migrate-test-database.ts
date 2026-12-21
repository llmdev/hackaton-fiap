// globalSetup dos testes de integração: aplica as migrações no banco de testes uma vez por execução.
import { runMigrations } from '../infrastructure/db/migrate.ts';
import { testDatabaseUrl } from './test-database.ts';

export default async function setup(): Promise<void> {
  await runMigrations(testDatabaseUrl());
}
