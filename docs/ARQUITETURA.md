# Arquitetura do Rotininha

> Visão consolidada e **atual** da arquitetura. Cada afirmação aqui é justificada por um ADR em [`docs/adr`](adr/README.md). Se este documento e um ADR aceito discordarem, o ADR vale, e este documento deve ser corrigido.

Última revisão: 2026-12-10

## Visão geral

O Rotininha é um produto com app web e app mobile, desenvolvido de forma **AI-first**: agentes de código fazem a maior parte da implementação, guiados pelos documentos deste repositório e corrigidos por sensores automáticos ([ADR-0001](adr/0001-desenvolvimento-ai-first-e-registro-de-decisoes.md), [ADR-0007](adr/0007-harness-engineering-guides-e-sensors.md)).

```
                 ┌───────────────────────────┐
                 │  apps/web  (Next.js)      │
  navegador ───▶ │  UI web  +  API HTTP      │ ◀─── apps/mobile (Expo / React Native)
                 │  app/api/**/route.ts      │        via libs/api-client
                 └─────────────┬─────────────┘
                               │ usa
        ┌──────────────────────┼────────────────────────┐
        ▼                      ▼                        ▼
 libs/core            libs/contracts           libs/design-tokens
 (núcleo de negócio:  (schemas Zod da API)     (cores, espaço, tipografia)
  domain + application)
```

## Camadas (Clean Architecture)

Decisão no [ADR-0012](adr/0012-clean-architecture-com-nucleo-em-libs-core.md). As dependências **sempre apontam para dentro**:

```
 Frameworks e drivers      apps/web (Next.js), apps/mobile (Expo), banco, UI
        │
 Adaptadores de interface  Route Handlers (controladores), libs/contracts (DTOs),
        │                  apps/web/src/server/infrastructure (implementações das portas),
        │                  libs/api-client (gateway HTTP do mobile)
        ▼
 Aplicação                 libs/core/src/application: casos de uso + portas (interfaces)
        │
        ▼
 Domínio                   libs/core/src/domain: entidades, objetos de valor, regras, DomainError
```

- `libs/core` é TypeScript puro: nenhum pacote externo, módulo do Node ou outra lib.
- `domain` não importa `application`.
- O que é externo (banco, relógio, ids, notificações) entra por uma **porta** declarada em `application` e implementada nos adaptadores.
- Casos de uso são montados com as implementações reais em `apps/web/src/server` (raiz de composição); Route Handlers e Server Actions só chamam casos de uso.

## Stack

| Camada | Escolha | ADR | Status |
|---|---|---|---|
| Monorepo | Nx | [0002](adr/0002-monorepo-nx.md) | Aceita |
| Web + backend | Next.js (App Router), API em Route Handlers | [0003](adr/0003-web-e-backend-nextjs.md) | Aceita |
| Mobile | React Native com Expo e Expo Router | [0004](adr/0004-mobile-react-native-expo.md) | Aceita |
| Design system | Só tokens compartilhados; componentes por plataforma | [0005](adr/0005-design-system-somente-tokens-compartilhados.md) | Aceita |
| Origem dos tokens | Gerados do `tokens.json` do design system Rotininha (artifact no claude.ai), 8 temas | [0011](adr/0011-tokens-gerados-do-design-system-rotininha.md) | Aceita |
| Arquitetura | Clean Architecture; núcleo de negócio em `libs/core` (`domain` + `application`) | [0012](adr/0012-clean-architecture-com-nucleo-em-libs-core.md) | Aceita |
| Linguagem e pacotes | TypeScript strict, pnpm, Node 24 | [0008](adr/0008-typescript-strict-e-pnpm.md) | Aceita |
| Testes unitários | Vitest nas libs | [0009](adr/0009-vitest-para-testes-unitarios.md) | Aceita |
| Estilização | CSS Modules + variáveis CSS (web), StyleSheet (mobile) | [0010](adr/0010-estilizacao-inicial-css-modules-e-stylesheet.md) | Aceita |
| Componentes de UI | `libs/ui-web` (React DOM) e `libs/ui-mobile` (React Native), ambos só com tokens do DS | [0014](adr/0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md) | Aceita |
| Banco e ORM | PostgreSQL no Neon (Docker no local), Drizzle; isolamento por família na aplicação | [0016](adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md) | Aceita |
| Autenticação | Better Auth; criança com papel `crianca`, aparelho vinculado e padrão de desenho | [0017](adr/0017-autenticacao-com-better-auth-e-acesso-da-crianca.md) | Aceita |
| Arquivos | Vercel Blob privado | [0018](adr/0018-uploads-no-vercel-blob-privado.md) | Aceita |
| Organização da UI | Feature-Sliced Design dentro dos apps; `core` intocado | [0019](adr/0019-feature-sliced-design-na-ui-dos-apps.md) | Aceita |
| Deploy e CI | Vercel (só produção), APK via EAS, GitHub Actions com Playwright | [0020](adr/0020-deploy-ci-e-ambientes.md) | Aceita |
| Erros e atualização | `application/problem+json`; polling no chat e nos alertas | [0021](adr/0021-erros-problem-json-e-atualizacao-por-polling.md) | Aceita |
| Acessibilidade | Preferências por criança no servidor, aplicadas pelo tema do app | [0022](adr/0022-preferencias-de-acessibilidade-persistidas-por-crianca.md) | Aceita |

Versões instaladas (2026-12-10): Nx 24.1, Next.js 16.4, React 19.3, Expo SDK 56 com React Native 0.85, TypeScript 6.0, Zod 4, ESLint 10. O Expo está na versão que o `@nx/expo` 24.1 suporta.

## Estrutura do repositório

Itens marcados com *(a criar)* ainda não existem; os demais já estão no repositório.

```
apps/
  web/                 Next.js: UI web e API HTTP
    src/app/           rotas (App Router)
    src/app/api/       Route Handlers (a API usada pelo mobile); exemplo: health/
    src/server/        raiz de composição: monta os casos de uso do core com os adaptadores (a criar)
    src/server/infrastructure/  implementações das portas: repositórios, relógio etc. (a criar)
    src/components/    só composição específica de uma tela; componentes reutilizáveis vão para libs/ui-web
  mobile/              Expo / React Native
    src/app/App.tsx    tela inicial (Expo Router ainda não configurado; ver ADR-0004)
    src/theme/         ThemeProvider/useTheme e registro das fontes
    src/components/    só composição específica de uma tela; componentes reutilizáveis vão para libs/ui-mobile
libs/
  ui-web/              componentes React DOM do DS, CSS Modules + tokens (@rotininha/ui-web) (a criar)
  ui-mobile/           componentes React Native do DS, StyleSheet + useTheme (@rotininha/ui-mobile) (a criar)
  design-tokens/       tokens do DS: src/tokens.json (fonte) → src/lib/generated.ts; adaptadores web/native; fonts/
  core/                núcleo de negócio (@rotininha/core), TypeScript puro
    src/domain/        entidades, objetos de valor, regras e erros de domínio
    src/application/   casos de uso e portas
  contracts/           schemas Zod de request/response (adaptador HTTP)
  api-client/          cliente HTTP tipado (adaptador do mobile)
docs/                  conhecimento do projeto (este diretório)
scripts/harness/       sensores computacionais próprios e ponte com os hooks
.githooks/             pre-commit (ativado por `pnpm install` via script `prepare`)
.claude/               hooks e skills do Claude Code
tools/scripts/         scripts de build do EAS gerados pelo Nx
```

Cada lib é um pacote do workspace (`@rotininha/<nome>`) com um único ponto de entrada em `src/index.ts`. Para usar uma lib num app, adicione `"@rotininha/<nome>": "workspace:*"` às `dependencies` do `package.json` do app e rode `pnpm install`.

## Fronteiras entre módulos

Impostas pela regra `@nx/enforce-module-boundaries` via tags. Um import fora destas regras **falha no lint**.

| Projeto | Tags | Pode importar |
|---|---|---|
| `apps/web` | `scope:web`, `type:app` | `scope:shared` |
| `apps/mobile` | `scope:mobile`, `type:app` | `scope:shared` |
| `libs/design-tokens` | `scope:shared`, `type:tokens` | nada |
| `libs/ui-web` *(a criar)* | `scope:web`, `type:ui` | `type:tokens` |
| `libs/ui-mobile` *(a criar)* | `scope:mobile`, `type:ui` | `type:tokens` |
| `libs/core` | `scope:shared`, `type:core` | nada (nem pacotes externos) |
| `libs/contracts` | `scope:shared`, `type:contracts` | `type:core` |
| `libs/api-client` | `scope:shared`, `type:api-client` | `type:contracts`, `type:core` |

Regras adicionais:

- `scope:web` e `scope:mobile` nunca importam um do outro.
- Libs `scope:shared` não importam `react`, `react-native`, `next`, `expo` nem módulos de Node específicos de servidor.
- Dentro de `libs/core`: `domain` não importa `application`, e nenhum arquivo importa algo não relativo (ESLint do próprio projeto).
- Componentes não contêm regra de negócio; usam casos de uso (via Server Action ou API) ou regras puras do `core`.
- Estilos usam apenas tokens de `libs/design-tokens` ([ADR-0005](adr/0005-design-system-somente-tokens-compartilhados.md)). Os valores vêm do design system Rotininha e nunca são editados à mão ([ADR-0011](adr/0011-tokens-gerados-do-design-system-rotininha.md)).

## Fluxo de dados

1. **Web:** Server Component ou Server Action → caso de uso de `libs/core` (montado em `apps/web/src/server`) → entidades do `domain`; portas implementadas em `apps/web/src/server/infrastructure`.
2. **Mobile:** tela → `api-client` → Route Handler em `apps/web` (valida com `contracts`, converte em entrada do caso de uso) → caso de uso → `domain`.
3. Route Handlers e Server Actions chamam **os mesmos casos de uso**: regra de negócio nunca é duplicada.

## Decisões em aberto

Estas decisões ainda **não foram tomadas**. Agentes não devem escolher por conta própria: pergunte ao humano ou proponha um ADR com status `Proposta`.

- Testes de componente (web e mobile). O E2E foi decidido no [ADR-0020](adr/0020-deploy-ci-e-ambientes.md).
- Navegação do mobile: configurar Expo Router, como prevê o ADR-0004.
Fechadas no grilling de 2026-12-14 a 2026-12-16 (ADRs 0016 a 0022): banco e ORM, autenticação, hospedagem e deploy, E2E, formato de erro e persistência das preferências de acessibilidade. O escopo funcional do produto está nos [requisitos](requisitos/visao-do-produto-e-requisitos.md), no [GLOSSARY.md](../GLOSSARY.md) e nas specs [001](features/001-regras-de-tarefas-e-gamificacao.md) e [002](features/002-familia-acesso-e-alertas.md). Também ficou decidido manter a estilização do [ADR-0010](adr/0010-estilizacao-inicial-css-modules-e-stylesheet.md) (CSS Modules e StyleSheet, sem Tailwind) e **não** ter funcionalidades de IA para o usuário final no MVP.

## Harness

Guides, sensors e como eles se encaixam no ciclo de desenvolvimento estão em [docs/harness](harness/README.md).
