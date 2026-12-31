# AGENTS.md — guia para agentes no Rotininha

Este arquivo é o ponto de entrada para qualquer agente de código (Claude Code, Codex, Cursor etc.). Ele é curto de propósito: diz **onde está cada coisa** e **como trabalhar**. O conhecimento detalhado está em [`docs/`](docs/README.md).

## 1. Antes de qualquer tarefa

1. Leia [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md): stack, estrutura, fronteiras e **decisões em aberto**.
2. Veja o [índice de ADRs](docs/adr/README.md) e leia os ADRs relacionados à tarefa.
3. Se a tarefa é uma feature, ela precisa de uma especificação em [`docs/features/`](docs/features/README.md). Se não existir, escreva uma e peça validação antes de implementar.
4. Consulte [`docs/harness/aprendizados.md`](docs/harness/aprendizados.md): erros que já aconteceram e não devem se repetir.

## 2. Regras inegociáveis

- **Não tome decisões de arquitetura em silêncio.** Se a tarefa exige algo listado em "Decisões em aberto" ou que contradiz um ADR, pare e pergunte, ou proponha um ADR com status `Proposta` (skill `/registrar-decisao`).
- **Respeite as fronteiras de módulo** da [tabela de fronteiras](docs/ARQUITETURA.md#fronteiras-entre-módulos). `apps/web` e `apps/mobile` nunca importam um do outro; libs `scope:shared` não importam React, Next.js, React Native nem Expo.
- **Clean Architecture** ([ADR-0012](docs/adr/0012-clean-architecture-com-nucleo-em-libs-core.md)): entidades e regras ficam em `libs/core/src/domain`, casos de uso e portas em `libs/core/src/application`, sempre com teste unitário. Nunca em componente, `route.ts` ou tela. O core é TypeScript puro: o que é externo entra por uma porta.
- **A API usada pelo mobile é HTTP** (Route Handlers em `apps/web/app/api`), validada com schemas de `libs/contracts`.
- **Estilo só com tokens** de `libs/design-tokens`. Nenhuma cor hex ou tamanho literal em componentes.
- **Toda interface passa pela skill `frontend-design`** ([ADR-0013](docs/adr/0013-interfaces-com-a-skill-frontend-design.md)): antes de escrever código de tela, página ou componente visual (web ou mobile), use a skill para planejar e depois criticar o design (Claude Code: plugin `frontend-design`; outros agentes: `.agents/skills/frontend-design/SKILL.md`). O design system é o briefing fixo: cor, tipografia e espaço vêm só dos tokens, e voz e acessibilidade seguem o guia do DS.
- **TypeScript strict**, sem `any`, sem `@ts-ignore` e sem desabilitar regras de lint para fazer um sensor passar.
- **Nunca commite direto na `main`** ([ADR-0015](docs/adr/0015-feature-branches-e-pull-requests.md)): todo trabalho acontece numa feature branch `<tipo>/<descricao>` e entra na `main` só por pull request (ver seção 3).
- **Não enfraqueça o harness.** Não remova, pule nem afrouxe hooks, testes ou regras de lint. Se um sensor parece errado, explique ao humano e proponha a mudança.

## 3. Fluxo de trabalho

0. **Criar a branch** a partir da `main` atualizada, antes do primeiro commit: `git switch -c <tipo>/<descricao-em-kebab-case>`, com tipo `feature`, `fix`, `docs`, `chore` ou `refactor`. Uma branch, um assunto.
1. **Entender:** ler os docs acima e o código existente relacionado.
2. **Especificar:** para features, garantir a spec em `docs/features/` com critérios de aceitação (skill `/nova-feature`).
3. **Planejar:** listar os arquivos e libs que serão tocados e conferir com as fronteiras.
4. **Implementar em passos pequenos**, começando por `domain` + testes, depois `contracts`, API, e por fim a UI.
5. **Rodar os sensores** (seção 6) e corrigir tudo antes de dizer que terminou.
6. **Registrar:** toda decisão nova vira ADR; se a arquitetura mudou, atualizar `docs/ARQUITETURA.md`; se você errou algo que um sensor ou guide poderia ter evitado, registrar em `docs/harness/aprendizados.md`.
7. **Abrir o pull request** para a `main` com o template [`.github/pull_request_template.md`](.github/pull_request_template.md) preenchido. O merge é squash, exige sensores passando e aprovação humana; agentes não fazem merge do próprio PR nem `push --force` na `main`.

## 4. Mapa do repositório

| Caminho | O que é |
|---|---|
| `apps/web` | Next.js: UI web e API HTTP. Rotas em `app/` ([ADR-0025](docs/adr/0025-roteador-do-web-na-raiz-do-projeto.md)), camadas do FSD em `src/`. `apps/web/AGENTS.md` é gerado pelo `next dev` e aponta para a documentação da versão instalada do Next: leia antes de usar APIs do Next |
| `apps/web-e2e` | E2E do web com Playwright ([ADR-0036](docs/adr/0036-e2e-com-playwright-em-projeto-web-e2e.md)) |
| `apps/mobile` | Expo / React Native |
| `libs/design-tokens` | tokens de design e adaptadores por plataforma |
| `libs/ui-web` / `libs/ui-mobile` | componentes de UI por plataforma, só com tokens ([ADR-0014](docs/adr/0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md)) |
| `libs/core` | núcleo de negócio: `src/domain` (entidades, regras) e `src/application` (casos de uso, portas) |
| `libs/contracts` | schemas Zod da API |
| `libs/api-client` | cliente HTTP tipado |
| `docs/` | arquitetura, ADRs, features, guias e harness |
| `scripts/harness/` | sensores próprios do projeto |
| `.claude/` | hooks e skills do Claude Code |
| `.agents/skills/` | skills para qualquer agente (ex.: `frontend-design`), travadas em `skills-lock.json` |

## 5. Rodando localmente

| Comando | O que sobe |
|---|---|
| `pnpm dev` | web e mobile juntos (`nx run-many -t dev`) |
| `pnpm web` | só a web e a API: Next.js em http://localhost:3000 |
| `pnpm mobile` | só o mobile: Expo/Metro em http://localhost:8081 (abra no Expo Go ou num emulador) |
| `pnpm db:up` / `pnpm db:down` | Postgres local em Docker (porta 5433). Antes, copie `apps/web/.env.example` para `apps/web/.env` |
| `pnpm db:migrate` / `pnpm db:seed` | aplica as migrações / apaga os dados e grava os dados fictícios |
| `pnpm db:generate` | gera a migração depois de mudar o schema Drizzle (commite o arquivo gerado) |

São servidores contínuos: um agente só deve subi-los em segundo plano e precisa derrubá-los ao terminar.

## 6. Sensores (rode antes de terminar)

| Comando | O que verifica |
|---|---|
| `pnpm harness` | tudo abaixo de uma vez (é o mesmo que o pre-commit roda) |
| `node scripts/harness/check-docs.mjs` | formato, numeração e índice dos ADRs e specs; links entre docs |
| `node scripts/harness/check-acceptance.mjs` | todo critério de aceitação tem id `CA-NNN-XX`; critério marcado `[x]` tem teste que cita o id ([ADR-0023](docs/adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md)) |
| `node scripts/harness/check-typecheck-targets.mjs` | todo projeto tem um `typecheck` que roda o `tsc` em todos os seus tsconfig, nunca o `echo` que o `@nx/js` põe no lugar ([ADR-0034](docs/adr/0034-typecheck-de-verdade-em-todo-projeto.md)) |
| `pnpm nx affected -t lint --base=HEAD` | ESLint: fronteiras de módulo, camadas do FSD, cores literais, `any`, `@ts-ignore` |
| `pnpm nx affected -t lint-styles --base=HEAD` | Stylelint: cor literal em `.css` (só `var(--…)` do design system) |
| `pnpm nx affected -t typecheck --base=HEAD` | TypeScript strict com `noUncheckedIndexedAccess` |
| `pnpm nx affected -t test --base=HEAD` | testes unitários (Vitest), testes de componente (Testing Library) e cobertura mínima do `libs/core` |
| `pnpm test:integration` | testes contra o Postgres real (isolamento por família, repositórios); precisa de `pnpm db:up`. Não roda no `harness`, só no CI: rode à mão ao mexer em `apps/web/src/server` |
| `pnpm e2e` | E2E do web com Playwright (`apps/web-e2e`, [ADR-0036](docs/adr/0036-e2e-com-playwright-em-projeto-web-e2e.md)): builda o web, sobe o `next start` na porta 3100 e grava migrações e seed no banco `rotininha_test_e2e`. Precisa de `pnpm db:up`, do banco criado (`docker exec rotininha-postgres-1 createdb -U rotininha rotininha_test_e2e`) e do Chromium (`pnpm exec playwright install --only-shell chromium`). Não roda no `harness`, só no CI: rode à mão ao mexer numa tela do fluxo central |

No Claude Code, hooks rodam esses sensores automaticamente: ESLint e docs a cada edição, tudo no fim do turno. O `git commit` também roda tudo pelo pre-commit. Quando um sensor falhar, leia a mensagem: ela diz o que corrigir e por quê.

## 7. Trabalhando com Nx

- Sempre `pnpm nx …` (nunca um `nx` global), e prefira `nx affected` a rodar ferramentas direto.
- Crie projetos com geradores, sempre com `--no-interactive` e as tags da [tabela de fronteiras](docs/ARQUITETURA.md#fronteiras-entre-módulos). Exemplo de lib:
  `pnpm nx g @nx/js:lib libs/<nome> --name=<nome> --importPath=@rotininha/<nome> --bundler=none --linter=eslint --unitTestRunner=vitest --testEnvironment=node --tags="scope:shared,type:<tipo>" --no-interactive`
- Depois de adicionar uma dependência entre projetos, rode `pnpm nx sync` (os hooks já fazem isso).
- No Windows, rode comandos do Nx com `NX_DAEMON=false` em contextos não interativos; o daemon pode travar (ver [aprendizados](docs/harness/aprendizados.md)).
- Instalar pacote com script de build: o pnpm 12 bloqueia e pede `pnpm approve-builds <pacote>`. Só aprove pacotes conhecidos e diga ao humano quais aprovou.

## 8. Guias de como fazer

- [Como registrar uma decisão](docs/guias/como-registrar-decisao.md)
- [Como desenvolver uma feature](docs/guias/como-desenvolver-feature.md)
- [Convenções de código](docs/guias/convencoes-de-codigo.md)

## 9. Idioma

- **Converse sempre em português do Brasil (pt-BR)** com o time: respostas, perguntas, planos, resumos e mensagens entre agentes. Vale mesmo quando a ferramenta, o erro ou a documentação lida estiver em inglês.
- Documentação, ADRs, specs, issues, descrições de PR e mensagens de commit em **português do Brasil**.
- Nomes de código (variáveis, funções, arquivos) em **inglês**.
