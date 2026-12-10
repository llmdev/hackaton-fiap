import baseConfig from '../../eslint.config.mjs';

const eslintConfig = [
  ...baseConfig,
  {
    ignores: ['**/out-tsc'],
  },
  {
    // Esta lib é a fonte dos valores visuais: aqui cores literais são permitidas (ADR-0005).
    files: ['**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
];

export default eslintConfig;
