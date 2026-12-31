import nx from '@nx/eslint-plugin';

// Sensores computacionais do harness (docs/harness/README.md).
// As mensagens são escritas para agentes: dizem o que corrigir e qual ADR justifica a regra.

const SHARED_BANNED = ['react', 'react-dom', 'react-native', 'react-native-*', 'next', 'next/*', 'expo', 'expo-*', '@expo/*'];

/**
 * Seletores do `no-restricted-syntax` que garantem estilo só com tokens (ADR-0005). Exportados porque um
 * projeto que acrescenta o próprio `no-restricted-syntax` substitui a regra inteira, e precisa repetir estes.
 */
export const TOKEN_SYNTAX_RESTRICTIONS = [
  {
    selector: 'Literal[value=/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
    message:
      'Cor literal em componente. POR QUÊ: o design system compartilha só tokens (docs/adr/0005-design-system-somente-tokens-compartilhados.md). COMO CORRIGIR: importe a cor de @rotininha/design-tokens; se ela não existir, adicione-a lá primeiro.',
  },
  {
    selector: 'Literal[value=/^(?:rgb|rgba|hsl|hsla)\\(/]',
    message:
      'Cor literal em componente. POR QUÊ: ADR-0005 (só tokens). COMO CORRIGIR: use uma cor de @rotininha/design-tokens.',
  },
];

const eslintConfig = [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: ['**/dist', '**/out-tsc', '**/.next', '**/.expo', '**/vitest.config.*.timestamp*', '**/test-output'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      // Fronteiras de módulo: docs/ARQUITETURA.md#fronteiras-entre-módulos (ADR-0002, ADR-0012, ADR-0014)
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [
            { sourceTag: 'scope:web', notDependOnLibsWithTags: ['scope:mobile'], onlyDependOnLibsWithTags: ['scope:shared', 'scope:web'] },
            { sourceTag: 'scope:mobile', notDependOnLibsWithTags: ['scope:web'], onlyDependOnLibsWithTags: ['scope:shared', 'scope:mobile'] },
            { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'], bannedExternalImports: SHARED_BANNED },
            { sourceTag: 'type:tokens', onlyDependOnLibsWithTags: [] },
            { sourceTag: 'type:core', onlyDependOnLibsWithTags: [] },
            // Componentes de UI (ADR-0014): apresentação pura, só tokens do design system
            { sourceTag: 'type:ui', onlyDependOnLibsWithTags: ['type:tokens'], bannedExternalImports: ['next', 'next/*', 'expo-router', 'expo-router/*'] },
            { sourceTag: 'type:contracts', onlyDependOnLibsWithTags: ['type:core'] },
            { sourceTag: 'type:api-client', onlyDependOnLibsWithTags: ['type:contracts', 'type:core'] },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts'],
    rules: {
      // TypeScript strict de verdade (ADR-0008)
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description', 'ts-ignore': true, 'ts-nocheck': true, minimumDescriptionLength: 10 },
      ],
    },
  },
  {
    // Estilo só com tokens (ADR-0005). Os padrões de 'files' são relativos ao eslint.config do projeto,
    // por isso valem para todos; libs/design-tokens desliga a regra no próprio config.
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      'no-restricted-syntax': ['error', ...TOKEN_SYNTAX_RESTRICTIONS],
    },
  },
];

export default eslintConfig;
