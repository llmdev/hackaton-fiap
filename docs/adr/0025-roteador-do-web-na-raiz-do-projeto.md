# ADR-0025: Roteador do web na raiz do projeto, fora do src

- **Status:** Proposta
- **Data:** 2026-12-17
- **Decisores:** agente, com o plano validado pelo time em 2026-12-17 (issue #12); aceita com o merge do PR

## Contexto

O [ADR-0019](0019-feature-sliced-design-na-ui-dos-apps.md) e o [ADR-0023](0023-ferramentas-da-apresentacao-e-sensores-para-codar.md) põem as camadas do Feature-Sliced Design em `apps/web/src` (incluindo `src/pages`) e mantêm o roteador do App Router em `src/app`.

Ao criar a primeira tela (issue #12), conferimos no Next.js 16 instalado (`next/dist/lib/find-pages-dir.js`) como ele acha as rotas:

- procura `pages/` e `app/` primeiro na raiz do projeto e só depois em `src/`;
- se existir `src/pages`, trata a pasta como **Pages Router**: cada slice do FSD viraria uma rota;
- se `pages/` e `app/` estiverem em pastas diferentes (uma na raiz, outra em `src/`), o build falha.

Ou seja, a camada `pages` do FSD em `src/pages` e o roteador em `src/app` não convivem.

## Decisão

1. **O roteador do web fica em `apps/web/app`**, na raiz do projeto web: rotas, layouts e Route Handlers (`apps/web/app/api/**/route.ts`).
2. **`apps/web/pages` existe vazia**, só com um `README.md`, para o Next.js ignorar `src/pages`. Nenhum `.ts`/`.tsx` entra nela.
3. **As camadas do FSD continuam em `apps/web/src`**: `providers`, `pages`, `widgets`, `features`, `entities`, `shared`, mais `server` (raiz de composição).
4. O roteador só importa `pages`, `providers` e `server`; o sensor `eslint-plugin-boundaries` em `apps/web/eslint.config.mjs` trata `app/` como a camada `router`.
5. O mobile não muda: o Expo Router continua em `apps/mobile/src/app`.

Este ADR complementa os ADRs 0019 e 0023 só no web. Onde eles dizem que `src/app` é o roteador do web, vale `apps/web/app`.

## Alternativas consideradas

- **Renomear a camada `pages` do web** (ex.: `screens`): foge do FSD e dos nomes do mobile, e o sensor teria camadas diferentes em cada app.
- **`pageExtensions` para o Pages Router ignorar `src/pages`:** a opção vale também para o App Router (`page.tsx` teria de mudar de nome) e quebra de forma silenciosa se alguém esquecer o sufixo.
- **Manter `src/pages` e aceitar as rotas fantasmas:** cada slice viraria uma URL pública e o build quebraria com componentes que não são páginas.

## Consequências

- É a estrutura que o guia oficial do FSD recomenda para Next.js com App Router.
- Os caminhos de Route Handler mudam em guias e specs: `apps/web/app/api/<recurso>/route.ts`.
- `apps/web/tsconfig.json` passa a ter `rootDir: "."` e incluir `app/**` e `src/**`.
- Sensores: `boundaries/dependencies` e `boundaries/no-unknown-files` no lint do web, com testes negativos em `apps/web/sensors/fsd-boundaries.spec.ts`; o build do Next.js (pre-commit e CI) falha se `pages/` e `app/` se desencontrarem. Ver [harness](../harness/README.md).
