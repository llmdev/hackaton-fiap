import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { e2eDatabaseUrl, e2ePort } from './support/e2e-env.ts';

// E2E do web com Playwright (ADR-0020, ADR-0036): `pnpm e2e` ou `pnpm nx e2e web-e2e`.
// Sobe o build de produção do Next (`next start`, o target `e2e` depende de `web:build`) numa porta própria,
// apontado para um banco só dos E2E. O globalSetup aplica as migrações e grava o seed antes dos testes.
// Local: `pnpm db:up` e o banco rotininha_test_e2e criado (docs/harness/README.md). CI: serviço postgres.
const port = e2ePort();
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  ...nxE2EPreset(import.meta.dirname, {
    testDir: './e2e',
    // Nunca abre o relatório sozinho: o harness e o CI rodam sem terminal interativo.
    openHtmlReport: 'never',
  }),
  // Os testes dividem um banco só, gravado uma vez pelo globalSetup: um de cada vez.
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  globalSetup: './support/global-setup.ts',
  use: {
    baseURL,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `pnpm exec next start --port ${port}`,
    cwd: resolve(import.meta.dirname, '../web'),
    url: `${baseURL}/api/health`,
    // Nunca reaproveita um servidor que já esteja na porta: ele poderia estar ligado a outro banco.
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: e2eDatabaseUrl(),
      DATABASE_DRIVER: 'pg',
      BETTER_AUTH_URL: baseURL,
      // Segredo descartável por execução: as sessões dos E2E não sobrevivem ao servidor.
      BETTER_AUTH_SECRET: randomBytes(32).toString('base64'),
    },
  },
  // Só o Chromium: o fluxo central é o mesmo nos navegadores, e cada navegador a mais pesa no CI.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
