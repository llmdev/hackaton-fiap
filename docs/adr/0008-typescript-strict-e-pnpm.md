# ADR-0008: TypeScript strict e pnpm

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha (aceita em 2026-12-10)

## Contexto

O artigo de harness engineering aponta a tipagem forte como uma das propriedades que tornam uma base de código fácil de "harnessar": o type checker vira um sensor gratuito. Também precisamos de um gerenciador de pacotes rápido e com bom suporte a workspaces. O pnpm já está instalado na máquina de desenvolvimento.

## Decisão

- Todo código é **TypeScript** com `strict: true`, `noUncheckedIndexedAccess: true` e sem `any` explícito (lint).
- Gerenciador de pacotes: **pnpm**, com workspaces.
- Node.js LTS atual (24.x).

## Alternativas consideradas

- **npm:** mais lento e com hoisting que esconde dependências não declaradas.
- **TypeScript não estrito:** reduz o valor do typecheck como sensor.

## Consequências

- `nx affected -t typecheck` passa a ser um sensor obrigatório.
- Dependências não declaradas falham cedo com pnpm.
