# Arquitetura do Rotininha

> Visão consolidada e **atual** da arquitetura. Cada afirmação aqui é justificada por um ADR em [`docs/adr`](adr/README.md). Se este documento e um ADR aceito discordarem, o ADR vale, e este documento deve ser corrigido.

Última revisão: 2026-12-31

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
| Pastas do core | Por contexto e, dentro dele, por papel: `entities`, `rules`, `ports`, `use-cases`, `adapters/in-memory` | [0024](adr/0024-pastas-por-papel-dentro-do-libs-core.md) | Aceita |
| Linguagem e pacotes | TypeScript strict, pnpm, Node 24 | [0008](adr/0008-typescript-strict-e-pnpm.md) | Aceita |
| Testes unitários | Vitest nas libs | [0009](adr/0009-vitest-para-testes-unitarios.md) | Aceita |
| Estilização | CSS Modules + variáveis CSS (web), StyleSheet (mobile) | [0010](adr/0010-estilizacao-inicial-css-modules-e-stylesheet.md) | Aceita |
| Componentes de UI | `libs/ui-web` (React DOM) e `libs/ui-mobile` (React Native), ambos só com tokens do DS | [0014](adr/0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md) | Aceita |
| Banco e ORM | PostgreSQL no Neon (Docker no local), Drizzle; isolamento por família na aplicação | [0016](adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md) | Aceita |
| Autenticação | Better Auth; criança com papel `crianca`, aparelho vinculado e padrão de desenho | [0017](adr/0017-autenticacao-com-better-auth-e-acesso-da-crianca.md) | Aceita |
| Arquivos | Vercel Blob privado | [0018](adr/0018-uploads-no-vercel-blob-privado.md) | Aceita |
| Organização da UI | Feature-Sliced Design dentro dos apps; `core` intocado | [0019](adr/0019-feature-sliced-design-na-ui-dos-apps.md) | Aceita |
| Deploy e CI | Vercel (só produção), APK via EAS, GitHub Actions com Playwright | [0020](adr/0020-deploy-ci-e-ambientes.md) | Aceita |
| Migrações no deploy | No build da Vercel (`pnpm deploy:build`), com o driver `pg`, só em produção | [0028](adr/0028-migracoes-no-build-da-vercel.md) | Proposta |
| E2E | Playwright em `apps/web-e2e`, contra o `next start` e um banco próprio; job `e2e` no CI, só Chromium | [0036](adr/0036-e2e-com-playwright-em-projeto-web-e2e.md) | Proposta |
| Gatilhos do CI | Uma vez por mudança: PR para a `main` e push na `main` | [0026](adr/0026-ci-uma-vez-por-mudanca.md) | Proposta |
| Erros e atualização | `application/problem+json`; polling no chat e nos alertas | [0021](adr/0021-erros-problem-json-e-atualizacao-por-polling.md) | Aceita |
| Acessibilidade | Preferências por criança no servidor, aplicadas pelo tema do app | [0022](adr/0022-preferencias-de-acessibilidade-persistidas-por-crianca.md) | Aceita |
| Testes e sensores da apresentação | Testing Library + Vitest; `eslint-plugin-boundaries` para o FSD; Postgres em Docker nos testes de integração; critério de aceitação ligado a teste | [0023](adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md) | Aceita |
| Roteador do web | App Router em `apps/web/app` (fora do `src`), para `src/pages` ser a camada do FSD | [0025](adr/0025-roteador-do-web-na-raiz-do-projeto.md) | Proposta |
| Acesso da criança | Usuário do Better Auth com e-mail `.invalid`; `linked_devices` e `child_credentials` só com hashes; plugin `/sign-in/pattern` | [0030](adr/0030-sessao-da-crianca-aparelho-vinculado-e-padrao.md) | Proposta |
| Aplicação das preferências | `child_preferences` ("Entrar sem desenho" segue na credencial); web por Server Action, app por `/api/eu/preferencias`; `resolveThemeId` e cache no SecureStore | [0033](adr/0033-aplicacao-das-preferencias-de-acessibilidade.md) | Proposta |
| Troca de senha | Link do Better Auth entregue pela porta `PasswordResetMailer`; sem provedor de e-mail, vai para o log | [0027](adr/0027-link-de-troca-de-senha-sem-provedor-de-email.md) | Proposta |
| API da criança | Rotas da própria Criança em `/api/eu/*`, ações devolvem o dia inteiro; o app recarrega ao ganhar foco, sem polling | [0031](adr/0031-api-da-crianca-em-eu-e-recarga-por-foco.md) | Proposta |
| Livro de Sementes | Tabela `seed_entries` (um lançamento por linha, detalhes em jsonb), saldo calculado no core | [0032](adr/0032-livro-de-sementes-no-postgres.md) | Proposta |
| Transação e idempotência | `inTransaction`/`currentDb` por AsyncLocalStorage em `db/transaction.ts` (único lugar com `.transaction(`); chave de idempotência na mesma transação da ação; criança travada com `FOR NO KEY UPDATE`; tabelas `idempotency_keys`, `skill_days`, `achievements`, `rewards`, `exchange_requests` | [0035](adr/0035-transacao-compartilhada-e-tabelas-de-progresso-e-loja.md) | Proposta |

Versões instaladas (2026-12-10): Nx 24.1, Next.js 16.4, React 19.3, Expo SDK 56 com React Native 0.85, TypeScript 6.0, Zod 4, ESLint 10. O Expo está na versão que o `@nx/expo` 24.1 suporta. Dados (2026-12-21): PostgreSQL 17 (Docker no local e no CI; o projeto do Neon precisa usar a mesma versão major), Drizzle ORM 0.45 e drizzle-kit 0.31.

## Estrutura do repositório

Itens marcados com *(a criar)* ainda não existem; os demais já estão no repositório.

```
apps/
  web/                 Next.js: UI web e API HTTP
    app/               roteador do App Router, fora do src (ADR-0025): rotas só compõem pages e providers;
                       (conta)/ tem entrar, criar conta e senha; (responsavel)/ é a área autenticada do responsável;
                       api/ tem os Route Handlers (auth/[...all] do Better Auth, me/, health/; eu/ é a área da Criança, ex.: eu/preferencias)
    pages/             vazia de propósito: faz o Next ignorar src/pages (ADR-0025)
    sensors/           testes negativos dos sensores do FSD e do Stylelint
    src/providers/     camada app do FSD: fontes, tokens (toCss) e estilos globais
    src/pages/         FSD: uma tela por slice (guardian-area = layout do responsável; week-preview = Semana;
                       sign-in, sign-up, forgot-password, reset-password, create-family, family, family-editor, family-history,
                       tasks, task-editor, child-preferences)
    src/widgets/       FSD: blocos grandes de uma tela (guardian-shell = menu lateral do responsável;
                       account-shell = moldura das telas de conta)
    src/features/      FSD: ações do usuário, ex.: confirmar tarefa; chamam casos de uso por Server Action
                       (sign-in, sign-up, senha, create-family, accept-invite, create-invite, sign-out, edit-family, remove-guardian,
                       save-task, delete-task, offer-choice, edit-preferences)
    src/entities/      FSD: apresentação de uma entidade do core, sem regra de negócio (child, family, guardian, task, preferences)
    src/shared/        FSD: utilitários de UI do app; componentes reutilizáveis vão para libs/ui-web
                       (lib/form-state: estado dos formulários; ui/account-form.module.css)
    src/server/        raiz de composição (composition.ts): monta os casos de uso do core com os adaptadores;
                       app-server.ts (servidor dentro do Next), session.ts (guardas de sessão: requireGuardian…),
                       account/ (conta do Responsável: Better Auth + casos de uso → Actor), http/ (problem+json, DTOs; route-kit.ts: withActor, withDomainErrors, parseBody, statusOf; my-day.ts: rotas /api/eu da Criança)
    src/server/infrastructure/  implementações das portas: db/ (schema Drizzle, cliente, migrações, seed; transaction.ts: transação compartilhada, ADR-0035),
                       auth/ (Better Auth, plugin do login da Criança e entrega do link de senha), family/, child/, task/ e seeds/ (repositórios Drizzle;
                       Tarefas, Ocorrências e Escolhas em jsonb no formato do core, ADR-0029; Livro de Sementes, ADR-0032),
                       access/ (aparelhos vinculados, credenciais da Criança, hash do padrão, alerta no log), preferences/ (preferências de acessibilidade, ADR-0033),
                       idempotency/, progress/ e rewards/ (chave de idempotência, dias de domínio, Conquistas, Recompensas e Pedidos de troca, ADR-0035),
                       storage/ (fotos: Vercel Blob privado com `BLOB_READ_WRITE_TOKEN`; sem ele, disco em `.data/uploads` no local),
                       system/ (relógio, ids, códigos de convite)
    src/server/testing/  apoio dos testes de integração contra o Postgres (*.integration.spec.ts)
  web-e2e/             E2E do web com Playwright (ADR-0036): e2e/ (testes), support/ (globalSetup com migrações e seed,
                       porta e banco dos E2E, contas do seed); playwright.config.mts sobe o `next start` na porta 3100
  mobile/              Expo / React Native, com Expo Router (entrada `expo-router/entry`)
    src/app/           roteador do Expo Router: `_layout.tsx` compõe providers e a pilha de telas; cada rota só reexporta uma page
    src/providers/     camada app do FSD: AppProviders (área segura, sessão, preferências da Criança aplicadas no tema do DS e na
                       acessibilidade, status bar) e registro das fontes (expo-font)
    src/pages/         FSD: uma tela por slice (start, child-picker, pattern-sign-in, guardian-sign-in, guardian-area,
                       pattern-setup, my-day = "Meu dia" da Criança, my-preferences = "Cores e som")
    src/widgets/       FSD: blocos grandes de uma tela (app-header: cabeçalho com menu e gaveta; featured-activity: atividade de agora;
                       day-timeline: linha do tempo Manhã/Tarde/Noite)
    src/features/      FSD: ações (sign-in-guardian…, choose-task = "Eu escolho", reorder-task = subir/descer,
                       change-palette-sound = a Criança troca paleta e som)
    src/entities/      FSD: apresentação (occurrence: cartão, status e períodos; seeds: saldo de Sementes;
                       preferences: PreferencesProvider, cache no SecureStore e mapa para o tema)
    src/shared/        api/ (api-client; cookie e token do aparelho no SecureStore), session/ (AccessProvider),
                       lib/use-focus-refresh (recarga ao ganhar foco, ADR-0031), testing/ (só testes)
                       mesmas camadas do FSD do web; features chamam a API pelo api-client e o Better Auth pelo cliente do Expo
libs/
  ui-web/              componentes React DOM do DS, CSS Modules + tokens (@rotininha/ui-web): Button, TextField, Notice, Card, Icon, Logo, PhotoField,
                       Avatar, Segmented, Switch, Select, ChipGroup
  ui-mobile/           componentes React Native do DS, StyleSheet + useTheme (@rotininha/ui-mobile): ThemeProvider, Button, MenuButton, Drawer, DrawerItem, PatternGrid, TextField, Notice, Avatar, Icon (react-native-svg), Card, OptionCard,
                       Segmented, SwitchRow; AccessibilityPreferencesProvider (useSimpleMode, useSoundEnabled, useReduceMotion)
  design-tokens/       tokens do DS: src/tokens.json (fonte) → src/lib/generated.ts; adaptadores web/native; fonts/;
                       src/lib/icons.ts (traços dos ícones, compartilhados por ui-web e ui-mobile)
  core/                núcleo de negócio (@rotininha/core), TypeScript puro
    src/domain/        <contexto>/entities e <contexto>/rules; shared/ com DomainError (ADR-0024)
    src/application/   ports/ comuns; <contexto>/ports e <contexto>/use-cases
    src/adapters/      in-memory/: portas em memória para testes (adaptadores reais ficam no apps/web)
  contracts/           schemas Zod de request/response (adaptador HTTP)
  api-client/          cliente HTTP tipado (adaptador do mobile): erros problem+json em ApiError, cabeçalhos por pedido;
                       um módulo por contexto (access-api.ts, my-day-api.ts, preferences-api.ts) montado sobre o transporte comum `http`
docs/                  conhecimento do projeto (este diretório)
scripts/harness/       sensores computacionais próprios e ponte com os hooks
.githooks/             pre-commit (ativado por `pnpm install` via script `prepare`)
.claude/               hooks e skills do Claude Code
tools/scripts/         scripts de build do EAS gerados pelo Nx
docker-compose.yml     Postgres local (porta 5433), com o banco rotininha_test dos testes de integração
```

Cada lib é um pacote do workspace (`@rotininha/<nome>`) com um único ponto de entrada em `src/index.ts`. Para usar uma lib num app, adicione `"@rotininha/<nome>": "workspace:*"` às `dependencies` do `package.json` do app e rode `pnpm install`.

## Fronteiras entre módulos

Impostas pela regra `@nx/enforce-module-boundaries` via tags. Um import fora destas regras **falha no lint**.

| Projeto | Tags | Pode importar |
|---|---|---|
| `apps/web` | `scope:web`, `type:app` | `scope:shared` |
| `apps/web-e2e` | `scope:web`, `type:e2e` | nada do app (testa pelo navegador; ADR-0036) |
| `apps/mobile` | `scope:mobile`, `type:app` | `scope:shared` |
| `libs/design-tokens` | `scope:shared`, `type:tokens` | nada |
| `libs/ui-web` | `scope:web`, `type:ui` | `type:tokens` |
| `libs/ui-mobile` | `scope:mobile`, `type:ui` | `type:tokens` |
| `libs/core` | `scope:shared`, `type:core` | nada (nem pacotes externos) |
| `libs/contracts` | `scope:shared`, `type:contracts` | `type:core` |
| `libs/api-client` | `scope:shared`, `type:api-client` | `type:contracts`, `type:core` |

Regras adicionais:

- `scope:web` e `scope:mobile` nunca importam um do outro.
- Libs `scope:shared` não importam `react`, `react-native`, `next`, `expo` nem módulos de Node específicos de servidor.
- Dentro de `libs/core`: `domain` não importa `application`, `domain` e `application` não importam `adapters` (exceto nos testes), e nenhum arquivo importa algo não relativo (ESLint do próprio projeto, [ADR-0024](adr/0024-pastas-por-papel-dentro-do-libs-core.md)).
- Componentes não contêm regra de negócio; usam casos de uso (via Server Action ou API) ou regras puras do `core`.

### Camadas de apresentação: Feature-Sliced Design

A UI de cada app segue o FSD ([ADR-0019](adr/0019-feature-sliced-design-na-ui-dos-apps.md), [ADR-0023](adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md)). O FSD é só a camada de apresentação da Clean Architecture: o domínio e os casos de uso continuam em `libs/core`.

| Camada FSD | Pasta | Pode importar |
|---|---|---|
| roteador | `app/` no web, `src/app` no mobile | pages e providers; no web também `src/server` (Route Handlers) |
| app | `src/providers` | todas abaixo |
| pages | `src/pages` | widgets, features, entities, shared |
| widgets | `src/widgets` | features, entities, shared |
| features | `src/features` | entities, shared |
| entities | `src/entities` | shared |
| shared | `src/shared` | nada do app (só libs) |

- Uma *slice* não importa outra da mesma camada (ex.: `features/confirmar-tarefa` não importa `features/pedir-troca`).
- O roteador do framework só compõe `pages` (e usa `providers` no layout raiz). No web ele fica em `apps/web/app`, fora do `src` ([ADR-0025](adr/0025-roteador-do-web-na-raiz-do-projeto.md)); no mobile, em `src/app`.
- `src/server` (raiz de composição) pode ser importado pelo roteador (Route Handlers) e por `features` (Server Actions).
- Sensor: `eslint-plugin-boundaries` no lint de cada app. No web, as regras ficam em `apps/web/eslint.config.mjs` e os testes negativos em `apps/web/sensors/fsd-boundaries.spec.ts`; todo arquivo de `app/` e `src/` precisa pertencer a uma camada. No mobile, as regras ficam em `apps/mobile/eslint.config.mjs` e o teste negativo em `apps/mobile/src/fsd-boundaries.spec.ts`.
- Estilos usam apenas tokens de `libs/design-tokens` ([ADR-0005](adr/0005-design-system-somente-tokens-compartilhados.md)). Os valores vêm do design system Rotininha e nunca são editados à mão ([ADR-0011](adr/0011-tokens-gerados-do-design-system-rotininha.md)). No CSS, o Stylelint (`stylelint.config.mjs`) barra cor hex, por nome e funções de cor; a única medida literal aceita é a espessura de borda (1.5px e 2px, como no CSS do DS, que não tem token para isso) e o ponto de quebra das media queries.

## Fluxo de dados

1. **Web:** Server Component ou Server Action → caso de uso de `libs/core` (montado em `apps/web/src/server`) → entidades do `domain`; portas implementadas em `apps/web/src/server/infrastructure`.
2. **Mobile:** tela → `api-client` → Route Handler em `apps/web` (valida com `contracts`, converte em entrada do caso de uso) → caso de uso → `domain`.
3. Route Handlers e Server Actions chamam **os mesmos casos de uso**: regra de negócio nunca é duplicada.

## Decisões em aberto

Estas decisões ainda **não foram tomadas**. Agentes não devem escolher por conta própria: pergunte ao humano ou proponha um ADR com status `Proposta`.

- **Provedor de e-mail** para o link de troca de senha. Até a escolha, o link vai para o log do servidor ([ADR-0027](adr/0027-link-de-troca-de-senha-sem-provedor-de-email.md)).

Novas dúvidas de arquitetura entram aqui antes de virar ADR.

Fechadas em 2026-12-16 ([ADR-0023](adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md)): testes de componente (Testing Library com Vitest), momento de configurar o Expo Router, sensor do FSD e Postgres em Docker nos testes de integração.
Fechadas no grilling de 2026-12-14 a 2026-12-16 (ADRs 0016 a 0022): banco e ORM, autenticação, hospedagem e deploy, E2E, formato de erro e persistência das preferências de acessibilidade. O escopo funcional do produto está nos [requisitos](requisitos/visao-do-produto-e-requisitos.md), no [GLOSSARY.md](../GLOSSARY.md) e nas specs [001](features/001-regras-de-tarefas-e-gamificacao.md) e [002](features/002-familia-acesso-e-alertas.md). Também ficou decidido manter a estilização do [ADR-0010](adr/0010-estilizacao-inicial-css-modules-e-stylesheet.md) (CSS Modules e StyleSheet, sem Tailwind) e **não** ter funcionalidades de IA para o usuário final no MVP.

## Harness

Guides, sensors e como eles se encaixam no ciclo de desenvolvimento estão em [docs/harness](harness/README.md).
