// globalSetup dos E2E: aplica as migrações e grava o seed no banco dos E2E, com os mesmos scripts de
// `pnpm db:migrate` e `pnpm db:seed`. Roda num processo à parte, como o harness roda os scripts, e sem o
// apps/web/.env: o banco vem só de E2E_DATABASE_URL.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { e2eDatabaseUrl } from './e2e-env.ts';

const webRoot = resolve(import.meta.dirname, '../../web');
const scripts = resolve(webRoot, 'src/server/infrastructure/db/scripts');

function runDatabaseScript(name: 'migrate' | 'seed'): void {
  const result = spawnSync(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', resolve(scripts, `${name}.ts`)], {
    cwd: webRoot,
    encoding: 'utf8',
    env: { ...process.env, DATABASE_URL: e2eDatabaseUrl(), DATABASE_DRIVER: 'pg' },
  });
  if (result.status !== 0) {
    throw new Error(
      `O ${name} do banco dos E2E falhou. Confira se o Postgres está no ar (pnpm db:up) e se o banco existe ` +
        `(docker exec rotininha-postgres-1 createdb -U rotininha rotininha_test_e2e).\n${result.stdout}${result.stderr}`,
    );
  }
}

export default function globalSetup(): void {
  runDatabaseScript('migrate');
  runDatabaseScript('seed');
}
