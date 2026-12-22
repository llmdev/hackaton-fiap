# Convenções de código

Convenções que valem para todo o monorepo. As que puderem ser verificadas por máquina devem virar regra de lint (ver [harness](../harness/README.md)).

## Geral

- TypeScript strict; sem `any`, `@ts-ignore` ou `eslint-disable` sem justificativa em comentário e aprovação humana.
- Código (nomes de variáveis, funções, arquivos, tipos) em inglês; docs e mensagens de commit em português.
- Arquivos em `kebab-case`; componentes React exportados em `PascalCase`.
- Exports nomeados; evite `export default`, exceto onde o framework exige (páginas e layouts do Next.js, rotas do Expo Router).
- Cada lib expõe sua API pública por um único `src/index.ts`. Não importe caminhos internos de outra lib.
- Imports relativos dentro das libs usam a extensão **`.ts`** (`import { x } from './lib/x.ts'`), nunca `.js`: o Turbopack (web) e o Metro (mobile) leem o código-fonte das libs direto. Entre libs, importe pelo nome do pacote (`@rotininha/contracts`).

## Core (Clean Architecture, [ADR-0012](../adr/0012-clean-architecture-com-nucleo-em-libs-core.md))

- `libs/core` só tem imports relativos: nada de pacotes externos, `node:*` ou outras libs. `src/domain` não importa `src/application`.
- Organize por contexto de negócio e, dentro dele, por papel ([ADR-0024](../adr/0024-pastas-por-papel-dentro-do-libs-core.md)): `domain/<contexto>/entities` e `domain/<contexto>/rules`; `application/<contexto>/ports` (uma porta por arquivo) e `application/<contexto>/use-cases` (um caso de uso por arquivo); portas comuns em `application/ports`; implementações em memória em `adapters/in-memory`, usadas só nos `.spec.ts`.
- Funções puras sempre que possível; datas e horários recebidos como parâmetro ou por uma porta `Clock` (nada de `new Date()` escondido em regra de negócio), para que os testes sejam determinísticos.
- Erros de domínio são `DomainError` com `code` estável (`<contexto>.<regra>`), não strings soltas. A tradução para HTTP ou texto de UI acontece nos adaptadores.
- Casos de uso recebem as dependências (portas) por parâmetro; nunca instanciam repositórios.
- Entidades nunca são serializadas direto para a API: o Route Handler converte para o DTO de `libs/contracts`.

## Persistência ([ADR-0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md))

- Schema Drizzle em `apps/web/src/server/infrastructure/db/schema.ts`; um repositório por porta do core, em `apps/web/src/server/infrastructure/<contexto>/drizzle-<porta>.ts`.
- Toda tabela de dados de uma Família tem `family_id`, e toda consulta de repositório filtra por ele. Cada repositório novo ganha um teste de integração (`*.integration.spec.ts`) que prova o isolamento.
- Toda tabela com dados de uma Criança referencia `children.id` com `onDelete: 'cascade'`: a exclusão definitiva (CA-002-09) depende disso, e um teste de integração (`children.integration.spec.ts`) falha se alguma coluna `child_id` não tiver a cascata. Arquivos (fotos) não estão no banco: o caso de uso apaga pelo `FileStorage`.
- Mudou o schema: rode `pnpm db:generate` e commite a migração gerada. Nunca edite uma migração já commitada; as migrações rodam em produção e precisam ser compatíveis com a versão anterior ([ADR-0020](../adr/0020-deploy-ci-e-ambientes.md)).
- Scripts que o Node roda direto (`db/scripts/*.ts`) só usam TypeScript que o Node apaga sem transformar: nada de *parameter properties* (`constructor(private readonly db)`), `enum` ou `namespace`. Por isso os repositórios declaram o campo e o atribuem no construtor.

## API

- Um Route Handler por recurso, em `apps/web/app/api/<recurso>/route.ts`.
- Toda entrada é validada com `schema.safeParse` de `libs/contracts`; resposta de erro com formato padronizado (a definir em ADR quando a primeira rota for criada).

## UI

- Toda tela, página ou componente visual nasce de um plano feito com a skill `frontend-design` ([ADR-0013](../adr/0013-interfaces-com-a-skill-frontend-design.md)). O plano escolhe tokens do DS (nunca inventa cores ou fontes), define layout e hierarquia e é revisado antes do código; depois do código, critique o resultado (screenshot quando possível).

- Componentes reutilizáveis ficam em `libs/ui-web` (React DOM, CSS Modules) e `libs/ui-mobile` (React Native, `useTheme()`), com o mesmo nome e a mesma API de props nas duas plataformas quando existirem nas duas ([ADR-0014](../adr/0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md)). Eles só importam `@rotininha/design-tokens`.
- Componentes não buscam dados diretamente nem contêm regra de negócio: recebem dados e callbacks por props.
- Valores visuais vêm de `libs/design-tokens`, que é gerado do design system Rotininha ([ADR-0011](../adr/0011-tokens-gerados-do-design-system-rotininha.md)). Na web use as variáveis com os nomes do DS (`var(--primary)`, `var(--space-5)`, `var(--type-body-size)`); no mobile use `useTheme()`. Antes de escolher uma cor, leia o uso dela em `colorUsage` (ex.: `danger` só para erro de sistema, nunca para tarefa não feita).
- Nunca edite `libs/design-tokens/src/lib/generated.ts` nem os valores do `tokens.json`: atualize o design system, copie o JSON e rode `pnpm nx run design-tokens:generate`.

## Testes

- Teste unitário ao lado do arquivo testado: `foo.ts` → `foo.spec.ts`.
- Cada critério de aceitação de uma spec tem pelo menos um teste que o referencia no nome.
- Testes contra o Postgres terminam em `.integration.spec.ts` e rodam só no target `test-integration` (`pnpm test:integration`, com `pnpm db:up` antes), nunca no `test`.
