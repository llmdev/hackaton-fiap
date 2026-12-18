import nx from '@nx/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';
import baseConfig from '../../eslint.config.mjs';

// Camadas do Feature-Sliced Design na UI do mobile (ADR-0019, ADR-0023), impostas pelo eslint-plugin-boundaries.
// Uma camada só importa as de baixo, e uma slice não importa outra da mesma camada.
// O teste negativo está em src/fsd-boundaries.spec.ts.

const LAYERS_BELOW = {
  app: ['providers', 'pages'],
  providers: ['pages', 'widgets', 'features', 'entities', 'shared'],
  pages: ['widgets', 'features', 'entities', 'shared'],
  widgets: ['features', 'entities', 'shared'],
  features: ['entities', 'shared'],
  entities: ['shared'],
  shared: [],
};

const SLICED = ['pages', 'widgets', 'features', 'entities'];

const sameSlice = (type) => ({
  from: { element: { type } },
  allow: { to: { element: { type, captured: { slice: '{{ from.element.captured.slice }}' } } } },
});

const FSD_MESSAGE =
  'Import entre camadas do FSD proibido: {{ from.element.type }} não pode importar {{ to.element.type }} (ou uma slice importou outra da mesma camada). ' +
  'POR QUÊ: no FSD uma camada só importa as de baixo (app → providers → pages → widgets → features → entities → shared) e slices da mesma camada não se conhecem (docs/adr/0019-feature-sliced-design-na-ui-dos-apps.md, docs/adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md). ' +
  'COMO CORRIGIR: mova o código compartilhado para uma camada abaixo das duas (ex.: entities ou shared, ou libs/ui-mobile se for componente do design system), ou faça a camada de cima compor as duas partes.';

const eslintConfig = [
  ...nx.configs['flat/react'],
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {},
  },
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        { type: 'providers', pattern: 'src/providers' },
        { type: 'pages', pattern: 'src/pages/*', capture: ['slice'] },
        { type: 'widgets', pattern: 'src/widgets/*', capture: ['slice'] },
        { type: 'features', pattern: 'src/features/*', capture: ['slice'] },
        { type: 'entities', pattern: 'src/entities/*', capture: ['slice'] },
        { type: 'shared', pattern: 'src/shared' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message: FSD_MESSAGE,
          policies: [
            // Camadas de baixo; camadas sem slices (app, providers, shared) também importam a si mesmas.
            ...Object.entries(LAYERS_BELOW).map(([type, below]) => ({
              from: { element: { type } },
              allow: { to: { element: { types: SLICED.includes(type) ? below : [type, ...below] } } },
            })),
            // Dentro da mesma slice, os arquivos se importam livremente.
            ...SLICED.map(sameSlice),
          ],
        },
      ],
    },
  },
  {
    ignores: ['.expo', 'web-build', 'cache', 'dist', '**/out-tsc'],
  },
];

export default eslintConfig;
