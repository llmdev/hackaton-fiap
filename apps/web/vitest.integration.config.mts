import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// Testes de integração contra Postgres real (ADR-0016, ADR-0023): `pnpm test:integration`.
// Local: `pnpm db:up` antes. CI: serviço postgres do GitHub Actions (.github/workflows/ci.yml).
// O banco é o de TEST_DATABASE_URL; os testes apagam os dados dele a cada caso.
const envFile = resolve(import.meta.dirname, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);
process.env['TEST_DATABASE_URL'] ??= 'postgres://rotininha:rotininha@localhost:5433/rotininha_test';

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/web-integration',
  test: {
    name: 'web-integration',
    watch: false,
    environment: 'node',
    include: ['src/**/*.integration.spec.ts'],
    globalSetup: ['./src/server/testing/migrate-test-database.ts'],
    // Todos os arquivos usam o mesmo banco: um de cada vez.
    fileParallelism: false,
    reporters: ['default'],
    testTimeout: 30_000,
  },
}));
