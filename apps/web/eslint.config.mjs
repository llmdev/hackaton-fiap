import nx from '@nx/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';
import nextVitals from 'eslint-config-next/core-web-vitals';
import baseConfig, { TOKEN_SYNTAX_RESTRICTIONS } from '../../eslint.config.mjs';

// Camadas do Feature-Sliced Design no web (ADR-0019, ADR-0023, ADR-0025).
// Fica aqui, e não na raiz, porque cada app tem as próprias pastas; o mobile tem a sua versão.
// Testes negativos que provam cada regra: apps/web/sensors/fsd-boundaries.spec.ts.

const WHY = 'POR QUÊ: no FSD uma camada só importa as de baixo e uma slice não importa outra da mesma camada (docs/adr/0019-feature-sliced-design-na-ui-dos-apps.md).';

// Ordem das camadas, de cima para baixo. `router` é o App Router (pasta app/), fora do src.
const FSD_ELEMENTS = [
  { type: 'router', pattern: 'app' },
  { type: 'providers', pattern: 'src/providers' },
  { type: 'pages', pattern: 'src/pages/*', capture: ['slice'] },
  { type: 'widgets', pattern: 'src/widgets/*', capture: ['slice'] },
  { type: 'features', pattern: 'src/features/*', capture: ['slice'] },
  { type: 'entities', pattern: 'src/entities/*', capture: ['slice'] },
  { type: 'shared', pattern: 'src/shared' },
  // Raiz de composição: monta os casos de uso do core com os adaptadores (ARQUITETURA.md).
  { type: 'server', pattern: 'src/server' },
];

/** Uma camada com slices pode importar a própria slice (arquivos internos dela). */
const sameSlice = (type) => ({
  from: { element: { type } },
  allow: { to: { element: { type, captured: { slice: '{{ from.element.captured.slice }}' } } } },
});

const allowLayers = (type, targets) => ({
  from: { element: { type } },
  allow: { to: { element: { types: { anyOf: targets } } } },
});

const eslintConfig = [
  ...nextVitals,
  ...nx.configs['flat/react-typescript'],
  ...baseConfig,
  {
    ignores: ['.next/**/*', '**/out-tsc'],
  },
  {
    settings: {
      // Rotas na raiz do projeto web, não na raiz do monorepo (ADR-0025).
      next: { rootDir: import.meta.dirname },
    },
  },
  {
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    ignores: ['**/*.spec.{ts,tsx}', 'src/test-setup.ts'],
    plugins: { boundaries },
    settings: {
      'boundaries/root-path': import.meta.dirname,
      'boundaries/elements': FSD_ELEMENTS,
      'boundaries/include': ['app/**/*', 'src/**/*'],
      'import/resolver': {
        typescript: { project: `${import.meta.dirname}/tsconfig.json` },
      },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message: `Import proibido pelo FSD: {{ from.element.types.[0] }} não pode importar {{ to.element.types.[0] }}. ${WHY} COMO CORRIGIR: mova o código para uma camada abaixo de quem usa (ex.: para entities ou shared), ou componha os dois na camada de cima. O roteador (app/) só importa pages e providers.`,
          policies: [
            allowLayers('router', ['pages', 'providers', 'server']),
            allowLayers('providers', ['pages', 'widgets', 'features', 'entities', 'shared']),
            allowLayers('pages', ['widgets', 'features', 'entities', 'shared']),
            allowLayers('widgets', ['features', 'entities', 'shared']),
            allowLayers('features', ['entities', 'shared', 'server']),
            allowLayers('entities', ['shared']),
            allowLayers('shared', ['shared']),
            allowLayers('server', ['server']),
            sameSlice('pages'),
            sameSlice('widgets'),
            sameSlice('features'),
            sameSlice('entities'),
            // Pacotes externos e libs do monorepo (fronteiras delas: @nx/enforce-module-boundaries).
            { allow: { to: { origin: ['external', 'core'] } } },
          ],
        },
      ],
      // Todo arquivo de código do app pertence a uma camada (a regra não aceita mensagem própria).
      'boundaries/no-unknown-files': 'error',
    },
  },
  {
    // Transação só pelo helper (ADR-0035). Repete os seletores de tokens da raiz porque este bloco
    // substitui o no-restricted-syntax inteiro. Teste negativo: sensors/transaction-boundary.spec.ts.
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    ignores: ['src/server/infrastructure/db/transaction.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...TOKEN_SYNTAX_RESTRICTIONS,
        {
          selector: "CallExpression[callee.type='MemberExpression'][callee.property.name='transaction']",
          message:
            'Transação aberta fora do helper. POR QUÊ: uma transação dentro de outra pega uma segunda conexão e trava esperando o lock da primeira; a chave de idempotência e as escritas da ação precisam da mesma transação (docs/adr/0035-transacao-compartilhada-e-tabelas-de-progresso-e-loja.md). COMO CORRIGIR: use inTransaction(db, fn, scope?) de src/server/infrastructure/db/transaction.ts e, nos repositórios, currentDb(this.db).',
        },
      ],
    },
  },
];

export default eslintConfig;
