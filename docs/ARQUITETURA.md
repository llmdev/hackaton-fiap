# Arquitetura do Rotininha

> Visão consolidada e **atual** da arquitetura. Cada afirmação aqui é justificada por um ADR em [`docs/adr`](adr/README.md). Se este documento e um ADR aceito discordarem, o ADR vale, e este documento deve ser corrigido.

Última revisão: 2026-12-10

## Visão geral

O Rotininha é um produto com app web e app mobile, desenvolvido de forma **AI-first**: agentes de código fazem a maior parte da implementação, guiados pelos documentos deste repositório e corrigidos por sensores automáticos ([ADR-0001](adr/0001-desenvolvimento-ai-first-e-registro-de-decisoes.md), [ADR-0007](adr/0007-harness-engineering-guides-e-sensors.md)).

```
                 ┌───────────────────────────┐
                 │  apps/web  (Next.js)      │
  navegador ───▶ │  UI web  +  API HTTP      │ ◀─── apps/mobile (Expo / React Native)
                 │  app/api/**/route.ts      │        via libs/core/api-client
                 └─────────────┬─────────────┘
                               │ usa
        ┌──────────────────────┼────────────────────────┐
        ▼                      ▼                        ▼
 libs/core/domain     libs/core/contracts      libs/design-tokens
 (regras puras)       (schemas Zod da API)     (cores, espaço, tipografia)
```

## Stack

| Camada | Escolha | ADR | Status |
|---|---|---|---|
| Monorepo | Nx | [0002](adr/0002-monorepo-nx.md) | Aceita |
| Web + backend | Next.js (App Router), API em Route Handlers | [0003](adr/0003-web-e-backend-nextjs.md) | Aceita |
| Mobile | React Native com Expo e Expo Router | [0004](adr/0004-mobile-react-native-expo.md) | Aceita |
| Design system | Só tokens compartilhados; componentes por plataforma | [0005](adr/0005-design-system-somente-tokens-compartilhados.md) | Aceita |
| Origem dos tokens | Gerados do `tokens.json` do design system Rotininha (artifact no claude.ai), 8 temas | [0011](adr/0011-tokens-gerados-do-design-system-rotininha.md) | Proposta |
| Núcleo | `domain`, `contracts` (Zod), `api-client` | [0006](adr/0006-libs-core-compartilhadas.md) | Aceita |
| Linguagem e pacotes | TypeScript strict, pnpm, Node 24 | [0008](adr/0008-typescript-strict-e-pnpm.md) | Aceita |
| Testes unitários | Vitest nas libs | [0009](adr/0009-vitest-para-testes-unitarios.md) | Aceita |
| Estilização | CSS Modules + variáveis CSS (web), StyleSheet (mobile) | [0010](adr/0010-estilizacao-inicial-css-modules-e-stylesheet.md) | Aceita |

Versões instaladas (2026-12-10): Nx 24.1, Next.js 16.4, React 19.3, Expo SDK 56 com React Native 0.85, TypeScript 6.0, Zod 4, ESLint 10. O Expo está na versão que o `@nx/expo` 24.1 suporta.

## Estrutura do repositório

Itens marcados com *(a criar)* ainda não existem; os demais já estão no repositório.

```
apps/
  web/                 Next.js: UI web e API HTTP
    src/app/           rotas (App Router)
    src/app/api/       Route Handlers (a API usada pelo mobile); exemplo: health/
    src/server/        serviços de aplicação e acesso a dados (só servidor) (a criar)
    src/components/    componentes da web (a criar)
  mobile/              Expo / React Native
    src/app/App.tsx    tela inicial (Expo Router ainda não configurado; ver ADR-0004)
    src/theme/         ThemeProvider/useTheme e registro das fontes
    src/components/    componentes do mobile (a criar)
libs/
  design-tokens/       tokens do DS: src/tokens.json (fonte) → src/lib/generated.ts; adaptadores web/native; fonts/
  core/
    domain/            entidades e regras puras
    contracts/         schemas Zod de request/response
    api-client/        cliente HTTP tipado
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
| `libs/core/domain` | `scope:shared`, `type:domain` | nada |
| `libs/core/contracts` | `scope:shared`, `type:contracts` | `type:domain` |
| `libs/core/api-client` | `scope:shared`, `type:api-client` | `type:contracts`, `type:domain` |

Regras adicionais:

- `scope:web` e `scope:mobile` nunca importam um do outro.
- Libs `scope:shared` não importam `react`, `react-native`, `next`, `expo` nem módulos de Node específicos de servidor.
- Componentes não contêm regra de negócio; chamam `domain` (direto ou via serviço/API).
- Estilos usam apenas tokens de `libs/design-tokens` ([ADR-0005](adr/0005-design-system-somente-tokens-compartilhados.md)). Os valores vêm do design system Rotininha e nunca são editados à mão ([ADR-0011](adr/0011-tokens-gerados-do-design-system-rotininha.md)).

## Fluxo de dados

1. **Web:** Server Component ou Server Action → serviço em `apps/web/src/server` → `domain`.
2. **Mobile:** tela → `api-client` → Route Handler em `apps/web` (valida com `contracts`) → serviço → `domain`.
3. Route Handlers e Server Actions chamam **os mesmos serviços**: regra de negócio nunca é duplicada.

## Decisões em aberto

Estas decisões ainda **não foram tomadas**. Agentes não devem escolher por conta própria: pergunte ao humano ou proponha um ADR com status `Proposta`.

- Banco de dados e ORM.
- Autenticação (provedor, sessão na web e token no mobile).
- Hospedagem e deploy (web/API e distribuição do mobile).
- Estilização definitiva: manter o [ADR-0010](adr/0010-estilizacao-inicial-css-modules-e-stylesheet.md) ou migrar para Tailwind/NativeWind consumindo os tokens.
- Testes de componente e E2E: web (Playwright?) e mobile (Maestro ou Detox?).
- Navegação do mobile: configurar Expo Router, como prevê o ADR-0004.
- Formato padrão de erro da API.
- Se o **produto** terá funcionalidades de IA (LLM) para o usuário final, e com qual provedor.
- Escopo funcional do produto (o que é uma "rotina", quem são os usuários). O guia do design system descreve um ponto de partida (responsável no web, criança de 6 a 18 anos no app, sementes, habilidades, nenhuma punição), mas isso ainda não virou spec.
- Persistência das preferências de acessibilidade por criança (tema, tamanho de fonte, fonte facilitada).

## Harness

Guides, sensors e como eles se encaixam no ciclo de desenvolvimento estão em [docs/harness](harness/README.md).
