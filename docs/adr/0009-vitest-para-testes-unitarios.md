# ADR-0009: Vitest para testes unitários das libs

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** agente, aceita pelo time em 2026-12-10

## Contexto

Ao criar o workspace, o gerador de libs do Nx exige um test runner. Testes unitários são o sensor mais barato do harness ([ADR-0007](0007-harness-engineering-guides-e-sensors.md)) e precisam existir desde o início em `libs/`.

## Decisão

- Libs em `libs/` usam **Vitest** (`@nx/vitest`), com ambiente `node`.
- Testes ficam ao lado do código (`foo.ts` → `foo.spec.ts`), com `describe`/`it`/`expect`/`vi` globais.
- Os apps ainda **não** têm test runner: a regra de negócio fica nas libs. Testes de componentes e E2E serão decididos em ADRs próprios.

## Alternativas consideradas

- **Jest:** padrão histórico do Nx e do React Native (`jest-expo`), porém mais lento e com mais configuração para ESM e TypeScript.

## Consequências

- `nx affected -t test` roda rápido e entra no hook de fim de turno e no pre-commit.
- Quando o mobile precisar de testes de componente, provavelmente usará `jest-expo`, criando dois runners no repositório.
