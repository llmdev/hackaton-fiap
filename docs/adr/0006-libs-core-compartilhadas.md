# ADR-0006: Núcleo compartilhado em libs/core

- **Status:** Substituída por ADR-0012
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha

> Substituído pelo [ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md): o núcleo virou o pacote `libs/core` (`@rotininha/core`) com as camadas `domain` e `application`, e `contracts` e `api-client` foram para `libs/contracts` e `libs/api-client`.

## Contexto

Web, backend e mobile precisam das mesmas regras de domínio, dos mesmos tipos e do mesmo contrato de API. Duplicar isso causa divergência, e agentes tendem a reescrever lógica que já existe quando não sabem onde ela está.

## Decisão

O que é "core" fica em libs independentes de plataforma:

| Lib | Conteúdo | Pode depender de |
|---|---|---|
| `libs/core/domain` | entidades, regras de negócio puras, funções de data e recorrência de rotinas | nada além de libs utilitárias puras |
| `libs/core/contracts` | schemas Zod de request e response da API e tipos inferidos | `domain` |
| `libs/core/api-client` | cliente HTTP tipado que consome a API usando `contracts` | `contracts` |

- Essas libs **não importam** React, Next.js, React Native, Expo nem APIs de navegador ou Node específicas.
- Toda regra de negócio nova nasce em `domain` com teste unitário.

## Alternativas consideradas

- **Lógica dentro de cada app:** duplicação e divergência.
- **Uma lib "shared" única:** vira depósito sem fronteiras claras.

## Consequências

- Testes de domínio rodam rápido e sem ambiente de UI: são o sensor mais barato do projeto.
- As fronteiras são impostas por tags Nx (`scope:shared`, `type:domain`, `type:contracts`, `type:api-client`).
