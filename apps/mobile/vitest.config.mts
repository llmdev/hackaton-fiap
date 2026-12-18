import { defineConfig } from 'vitest/config';
import { reactNative } from 'vitest-native';

// Testes de componente com Testing Library sobre o React Native real (ADR-0023).
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/mobile',
  plugins: [reactNative()],
  test: {
    name: 'mobile',
    watch: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    reporters: ['default'],
    testTimeout: 30_000,
  },
}));
