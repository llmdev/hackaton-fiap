# ADR-0034: Typecheck de verdade em todo projeto, sem noEmit nos tsconfig referenciados

- **Status:** Proposta
- **Data:** 2026-12-31
- **Decisores:** agente + revisão humana

> Complementa o [ADR-0007](0007-harness-engineering-guides-e-sensors.md) (typecheck como sensor) e o [ADR-0008](0008-typescript-strict-e-pnpm.md) (TypeScript strict).

## Contexto

O alvo `typecheck` dos projetos é inferido pelo plugin `@nx/js/typescript` (`nx.json`), que roda `tsc --build --emitDeclarationOnly` sobre o `tsconfig.json` de cada projeto. Dois comportamentos do plugin (versão 24.1) deixavam projetos sem checagem, e o `nx affected -t typecheck` do harness e do CI ficava verde mesmo assim:

1. **`noEmit: true` num tsconfig referenciado desliga o alvo.** O `tsc --build` não aceita `noEmit`, então o plugin troca o comando por um `echo "The 'typecheck' target is disabled…"`. O `apps/mobile/tsconfig.spec.json` tinha `noEmit: true`, e o typecheck do app mobile (código e testes) não rodava. Um erro TS2883 passou assim no PR #52.
2. **Projeto Next.js não ganha alvo.** O plugin pula projetos com `next.config.*`. O `apps/web` não tinha `typecheck`: o código do app só era checado pelo `next build`, e os testes (`tsconfig.spec.json`) por nada. Com o alvo ligado, apareceram 10 erros de tipo em testes do web e um erro de configuração (`declarationMap` sem `declaration`).

## Decisão

1. **Nenhum tsconfig referenciado no `tsconfig.json` de um projeto inferido pelo `@nx/js` usa `noEmit: true`.** O tsconfig de testes declara `outDir: ./out-tsc/vitest` (ignorado pelo git), como as libs já faziam; o `tsc --build` grava ali só as declarações. No mobile, o `tsconfig.spec.json` já tinha esse `outDir`: a única mudança foi tirar o `noEmit: true`.
2. **Projeto que o plugin não cobre declara o alvo `typecheck` à mão**, com `dependsOn: ["^typecheck"]` e um `tsc --noEmit -p <arquivo>` para cada tsconfig do projeto. Hoje só o `apps/web` (em `apps/web/package.json`).
3. **Sensor `scripts/harness/check-typecheck-targets.mjs`**: lê o grafo do Nx e falha se algum projeto não tem `typecheck`, se o alvo não roda `tsc` (o `echo` do plugin) ou se algum tsconfig da raiz do projeto fica de fora (nem referenciado no `tsconfig.json` do `tsc --build`, nem passado com `-p`). Roda no fim de turno, no pre-commit (`scripts/harness/hook.mjs`) e no CI.

## Alternativas consideradas

- **Trocar o alvo inferido por `tsc --noEmit -p` em todos os projetos:** abriria mão do `tsc --build` incremental e do cache por referências que o plugin monta, só para contornar um caso.
- **Desligar a inferência do typecheck no mobile e declarar o alvo à mão:** funciona, mas esconde a causa (o `noEmit`), e outro projeto gerado com o mesmo tsconfig cairia no mesmo buraco sem aviso.
- **Só corrigir o mobile, sem sensor:** o próximo `noEmit` vindo de um gerador do Nx desligaria o alvo de novo em silêncio.

## Consequências

- O typecheck do mobile e do web cobre o código e os testes, no harness e no CI.
- Testes de integração do web passam a ser checados; o helper `selectRows` (`apps/web/src/server/testing/test-database.ts`) lê o resultado de SQL cru sem `any`, já que o tipo `Database` comum aos dois drivers devolve `unknown` em `db.execute`.
- Um projeto novo, gerado pelo Nx, que traga `noEmit` no tsconfig ou que o plugin não cubra, faz o `check-typecheck-targets` falhar com a correção na mensagem.
- Guides e sensors: entrada em [aprendizados](../harness/aprendizados.md), linha no [mapa do harness](../harness/README.md) e o comando na seção 6 do `AGENTS.md`.
