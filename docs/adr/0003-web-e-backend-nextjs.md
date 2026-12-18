# ADR-0003: Web e backend em Next.js, com API HTTP via Route Handlers

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha

> Os Route Handlers ficam em `apps/web/app/api` desde o [ADR-0025](0025-roteador-do-web-na-raiz-do-projeto.md).

## Contexto

Precisamos de um app web e de um backend. O app mobile também consome esse backend. Ter um só app Next.js para as duas funções reduz a infraestrutura de um projeto de hackaton.

## Decisão

- `apps/web` é um app **Next.js (App Router)** que serve a interface web **e** o backend.
- Toda funcionalidade que o mobile usa é exposta como **API HTTP em Route Handlers** (`apps/web/src/app/api/**/route.ts`).
- **Server Actions** podem ser usadas apenas para interações exclusivas da web, e devem chamar a mesma camada de serviço que os Route Handlers, nunca duplicar regra de negócio.
- Entradas e saídas da API são validadas com os schemas Zod de `libs/contracts` (ver [ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md)).
- Regra de negócio não fica em `route.ts` nem em componentes: fica no núcleo `libs/core` (entidades e casos de uso), montado em `apps/web/src/server`.

## Alternativas consideradas

- **Backend separado (NestJS, Fastify):** mais um deploy e mais um projeto para manter.
- **Só Server Actions:** o app mobile não consegue chamá-las.

## Consequências

- Um deploy para web e API.
- A API precisa ser versionável e estável para o mobile, que não atualiza junto com a web.
- Sensor planejado: teste de contrato que garante que cada Route Handler valida a entrada com um schema de `contracts`.
