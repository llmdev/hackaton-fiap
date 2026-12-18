import baseConfig from '../../eslint.config.mjs';

// Regras de dependência da Clean Architecture dentro do core (ADR-0012).
// As mensagens seguem o formato do harness: o que está errado, por quê e como corrigir.

const noExternalImports = {
  regex: '^(?!\\.{1,2}/)',
  message:
    'O core não importa pacotes externos nem módulos do Node (ADR-0012): ele precisa rodar igual no servidor, na web e no mobile, e ser testável sem infraestrutura. COMO CORRIGIR: se precisa de algo externo (banco, data atual, gerar id, HTTP), declare uma porta (interface) em src/application e implemente-a num adaptador fora do core, por exemplo em apps/web/src/server/infrastructure.',
};

const domainMustNotImportApplication = {
  group: ['**/application', '**/application/**'],
  message:
    'A camada domain não pode importar application (ADR-0012): as dependências apontam para dentro, e entidades não conhecem casos de uso. COMO CORRIGIR: mova a regra para a entidade ou objeto de valor em src/domain, ou faça o caso de uso em src/application chamar o domínio.',
};

const innerLayersMustNotImportAdapters = {
  group: ['**/adapters', '**/adapters/**'],
  message:
    'domain e application não importam adapters (ADR-0012, ADR-0024): adaptadores implementam as portas e dependem das camadas de dentro, nunca o contrário. COMO CORRIGIR: dependa da porta (interface em application/<contexto>/ports) e receba a implementação por parâmetro; adaptadores em memória só entram nos arquivos .spec.ts.',
};

const eslintConfig = [
  ...baseConfig,
  {
    ignores: ['**/out-tsc'],
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noExternalImports] }],
    },
  },
  {
    files: ['src/application/**/*.ts'],
    ignores: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noExternalImports, innerLayersMustNotImportAdapters] }],
    },
  },
  {
    files: ['src/domain/**/*.ts'],
    ignores: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noExternalImports, domainMustNotImportApplication, innerLayersMustNotImportAdapters] }],
    },
  },
];

export default eslintConfig;
