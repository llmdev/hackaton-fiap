import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Testes de componente com Testing Library + jsdom (ADR-0023).
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/libs/ui-web',
  plugins: [react()],
  test: {
    name: 'ui-web',
    watch: false,
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    // Classes dos CSS Modules sem hash nos testes, para afirmar a variante pelo nome da classe.
    css: { modules: { classNameStrategy: 'non-scoped' as const } },
    // O sensor de fronteiras cria um ESLint completo: a primeira carga passa de 5 s com o harness em paralelo.
    testTimeout: 30_000,
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
