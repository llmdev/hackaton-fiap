import { defineConfig } from 'vitest/config';
import { reactNative } from 'vitest-native';

// Testes de componente com Testing Library sobre o React Native real (ADR-0023).
// O plugin vitest-native transforma o React Native e simula só os módulos nativos.
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/libs/ui-mobile',
  plugins: [reactNative()],
  test: {
    name: 'ui-mobile',
    watch: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    reporters: ['default'],
  },
}));
