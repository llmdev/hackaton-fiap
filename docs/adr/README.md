# Registro de decisões (ADRs)

Cada decisão de arquitetura, stack, convenção ou processo do Rotininha fica registrada aqui. Para criar uma nova, use [o template](template.md) ou a skill `/registrar-decisao`. As regras estão no [ADR-0001](0001-desenvolvimento-ai-first-e-registro-de-decisoes.md).

O sensor `node scripts/harness/check-docs.mjs` falha se um ADR existir e não estiver nesta tabela.

| Nº | Decisão | Status |
|---|---|---|
| [0001](0001-desenvolvimento-ai-first-e-registro-de-decisoes.md) | Desenvolvimento AI-first com decisões registradas em ADRs | Aceita |
| [0002](0002-monorepo-nx.md) | Monorepo com Nx | Aceita |
| [0003](0003-web-e-backend-nextjs.md) | Web e backend em Next.js, API via Route Handlers | Aceita |
| [0004](0004-mobile-react-native-expo.md) | Mobile em React Native com Expo | Aceita |
| [0005](0005-design-system-somente-tokens-compartilhados.md) | Design system compartilha apenas tokens | Aceita |
| [0006](0006-libs-core-compartilhadas.md) | Núcleo compartilhado em libs/core | Substituída por ADR-0012 |
| [0007](0007-harness-engineering-guides-e-sensors.md) | Harness engineering com guides e sensors | Aceita |
| [0008](0008-typescript-strict-e-pnpm.md) | TypeScript strict e pnpm | Aceita |
| [0009](0009-vitest-para-testes-unitarios.md) | Vitest para testes unitários das libs | Aceita |
| [0010](0010-estilizacao-inicial-css-modules-e-stylesheet.md) | Estilização inicial com CSS Modules na web e StyleSheet no mobile | Aceita |
| [0011](0011-tokens-gerados-do-design-system-rotininha.md) | Tokens gerados a partir do design system Rotininha | Aceita |
| [0012](0012-clean-architecture-com-nucleo-em-libs-core.md) | Clean Architecture com o núcleo de negócio em libs/core | Aceita |
| [0013](0013-interfaces-com-a-skill-frontend-design.md) | Interfaces desenvolvidas com a skill frontend-design | Aceita |
| [0014](0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md) | Bibliotecas de componentes ui-web e ui-mobile | Aceita |
| [0015](0015-feature-branches-e-pull-requests.md) | Feature branches com integração por pull request | Aceita |
| [0016](0016-postgres-neon-drizzle-e-isolamento-por-familia.md) | Postgres no Neon com Drizzle e isolamento por família na aplicação | Aceita |
| [0017](0017-autenticacao-com-better-auth-e-acesso-da-crianca.md) | Autenticação com Better Auth e acesso da criança por aparelho vinculado | Aceita |
| [0018](0018-uploads-no-vercel-blob-privado.md) | Uploads de imagem no Vercel Blob privado | Aceita |
| [0019](0019-feature-sliced-design-na-ui-dos-apps.md) | Feature-Sliced Design na UI dos apps | Aceita |
| [0020](0020-deploy-ci-e-ambientes.md) | Deploy na Vercel, APK via EAS e CI no GitHub Actions | Aceita |
| [0021](0021-erros-problem-json-e-atualizacao-por-polling.md) | Erros da API em problem+json e atualização por polling | Aceita |
| [0022](0022-preferencias-de-acessibilidade-persistidas-por-crianca.md) | Preferências de acessibilidade persistidas por criança no servidor | Aceita |
| [0023](0023-ferramentas-da-apresentacao-e-sensores-para-codar.md) | Ferramentas da camada de apresentação e sensores para começar a codar | Aceita |
| [0024](0024-pastas-por-papel-dentro-do-libs-core.md) | Pastas por papel dentro do libs/core | Aceita |
| [0025](0025-roteador-do-web-na-raiz-do-projeto.md) | Roteador do web na raiz do projeto, fora do src | Proposta |
| [0026](0026-ci-uma-vez-por-mudanca.md) | CI roda uma vez por mudança, no pull request e no push da main | Proposta |
| [0027](0027-link-de-troca-de-senha-sem-provedor-de-email.md) | Link de troca de senha atrás de uma porta, sem provedor de e-mail no MVP | Proposta |
| [0028](0028-migracoes-no-build-da-vercel.md) | Migrações no build da Vercel, com o driver pg e só em produção | Proposta |
| [0029](0029-persistencia-de-tarefas-ocorrencias-e-escolhas.md) | Persistência de Tarefas, Ocorrências e Escolhas | Proposta |
| [0030](0030-sessao-da-crianca-aparelho-vinculado-e-padrao.md) | Sessão da Criança no Better Auth, Aparelho vinculado e Padrão de desenho guardados só em hash | Proposta |
| [0031](0031-api-da-crianca-em-eu-e-recarga-por-foco.md) | API da Criança em /api/eu, kit de Route Handler e recarga por foco | Proposta |
| [0032](0032-livro-de-sementes-no-postgres.md) | Livro de Sementes no Postgres | Proposta |
| [0033](0033-aplicacao-das-preferencias-de-acessibilidade.md) | Aplicação das Preferências de acessibilidade no servidor, no web e no app | Proposta |
| [0034](0034-typecheck-de-verdade-em-todo-projeto.md) | Typecheck de verdade em todo projeto, sem noEmit nos tsconfig referenciados | Proposta |
| [0035](0035-transacao-compartilhada-e-tabelas-de-progresso-e-loja.md) | Transação compartilhada por contexto e tabelas de progresso e loja | Proposta |
| [0036](0036-e2e-com-playwright-em-projeto-web-e2e.md) | E2E com Playwright num projeto web-e2e, contra o build de produção e um banco próprio | Proposta |
