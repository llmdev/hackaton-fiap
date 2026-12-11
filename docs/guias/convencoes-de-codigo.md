# Convenções de código

Convenções que valem para todo o monorepo. As que puderem ser verificadas por máquina devem virar regra de lint (ver [harness](../harness/README.md)).

## Geral

- TypeScript strict; sem `any`, `@ts-ignore` ou `eslint-disable` sem justificativa em comentário e aprovação humana.
- Código (nomes de variáveis, funções, arquivos, tipos) em inglês; docs e mensagens de commit em português.
- Arquivos em `kebab-case`; componentes React exportados em `PascalCase`.
- Exports nomeados; evite `export default`, exceto onde o framework exige (páginas e layouts do Next.js, rotas do Expo Router).
- Cada lib expõe sua API pública por um único `src/index.ts`. Não importe caminhos internos de outra lib.
- Imports relativos dentro das libs usam a extensão **`.ts`** (`import { x } from './lib/x.ts'`), nunca `.js`: o Turbopack (web) e o Metro (mobile) leem o código-fonte das libs direto. Entre libs, importe pelo nome do pacote (`@rotininha/contracts`).

## Domínio

- Funções puras sempre que possível; datas e horários recebidos como parâmetro (nada de `new Date()` escondido em regra de negócio), para que os testes sejam determinísticos.
- Erros de domínio são tipos explícitos, não strings soltas.

## API

- Um Route Handler por recurso, em `apps/web/src/app/api/<recurso>/route.ts`.
- Toda entrada é validada com `schema.safeParse` de `libs/core/contracts`; resposta de erro com formato padronizado (a definir em ADR quando a primeira rota for criada).

## UI

- Componentes não buscam dados diretamente nem contêm regra de negócio.
- Valores visuais vêm de `libs/design-tokens`, que é gerado do design system Rotininha ([ADR-0011](../adr/0011-tokens-gerados-do-design-system-rotininha.md)). Na web use as variáveis com os nomes do DS (`var(--primary)`, `var(--space-5)`, `var(--type-body-size)`); no mobile use `useTheme()`. Antes de escolher uma cor, leia o uso dela em `colorUsage` (ex.: `danger` só para erro de sistema, nunca para tarefa não feita).
- Nunca edite `libs/design-tokens/src/lib/generated.ts` nem os valores do `tokens.json`: atualize o design system, copie o JSON e rode `pnpm nx run design-tokens:generate`.

## Testes

- Teste unitário ao lado do arquivo testado: `foo.ts` → `foo.spec.ts`.
- Cada critério de aceitação de uma spec tem pelo menos um teste que o referencia no nome.
