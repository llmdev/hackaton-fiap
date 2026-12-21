import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Testes de componente do web com Testing Library + jsdom (ADR-0023), e os testes negativos dos sensores
// (sensors/), que rodam em node.
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/web',
  plugins: [react()],
  resolve: {
    alias: { '@': resolve(import.meta.dirname, 'src') },
  },
  test: {
    name: 'web',
    watch: false,
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['{src,sensors}/**/*.{test,spec}.{ts,tsx}'],
    // Testes contra o Postgres ficam no target test-integration (vitest.integration.config.mts).
    exclude: ['**/*.integration.spec.ts', '**/node_modules/**'],
    reporters: ['default'],
    css: { modules: { classNameStrategy: 'non-scoped' as const } },
    // Os sensores criam um ESLint/Stylelint completo por arquivo: dá tempo para a primeira carga.
    testTimeout: 30_000,
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
