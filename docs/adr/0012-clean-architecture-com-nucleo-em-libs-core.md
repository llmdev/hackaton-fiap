# ADR-0012: Clean Architecture com o núcleo de negócio em libs/core

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time (decidiu adotar Clean Architecture com o núcleo em `libs/core` em 2026-12-10); organização interna e sensores propostos pelo agente

> Os Route Handlers ficam em `apps/web/app/api` desde o [ADR-0025](0025-roteador-do-web-na-raiz-do-projeto.md).

## Contexto

O [ADR-0006](0006-libs-core-compartilhadas.md) separou o "core" em três libs dentro de `libs/core/`: `domain`, `contracts` e `api-client`. Só `domain` era regra de negócio. `contracts` (schemas da API HTTP) e `api-client` (cliente HTTP) são detalhes de entrega, e não núcleo. Faltava também um lugar para os casos de uso e uma regra clara de direção das dependências.

O time decidiu organizar o projeto em camadas de Clean Architecture, com o núcleo de negócio (entidades e regras) no pacote `core` dentro de `libs`.

## Decisão

### Camadas

As dependências **sempre apontam para dentro**. Uma camada só conhece as camadas mais internas.

| Camada (de dentro para fora) | O que contém | Onde fica |
|---|---|---|
| **Domínio** (entidades) | entidades, objetos de valor, regras e erros de domínio (`DomainError`) | `libs/core/src/domain` |
| **Aplicação** (casos de uso) | casos de uso e **portas**: interfaces de repositórios e de serviços externos (relógio, ids, notificações) | `libs/core/src/application` |
| **Adaptadores de interface** | controladores HTTP (Route Handlers), schemas de entrada e saída, implementações das portas (repositórios, gateways), cliente HTTP | `apps/web/src/app/api`, `apps/web/src/server/infrastructure`, `libs/contracts`, `libs/api-client` |
| **Frameworks e drivers** | Next.js, Expo/React Native, banco de dados, UI | `apps/web`, `apps/mobile` |

### Pacotes

- **`libs/core` (`@rotininha/core`)** é o núcleo de negócio. É o único lugar de entidades, regras e casos de uso, e substitui `@rotininha/domain`.
- **`libs/contracts` (`@rotininha/contracts`)** e **`libs/api-client` (`@rotininha/api-client`)** saem de `libs/core/`, porque são adaptadores e não núcleo. Os nomes dos pacotes não mudam.

### Regras

1. **`core` é TypeScript puro.** Não importa pacotes externos (nem Zod), módulos do Node, React, Next.js, Expo nem outras libs do workspace.
2. **`domain` não importa `application`.**
3. **Inversão de dependência:** o que é externo entra por uma porta (interface) declarada em `application` e implementada fora do core. A data atual, por exemplo, chega por uma porta `Clock` ou como parâmetro, e nunca por `new Date()` dentro de uma regra.
4. **Composição no servidor:** os casos de uso são montados com as implementações reais das portas em `apps/web/src/server` (raiz de composição). Route Handlers e Server Actions chamam os casos de uso, e não acessam o banco direto.
5. **Mobile:** fala com o servidor só pela API HTTP (`libs/api-client`). Pode importar `@rotininha/core` para usar entidades e regras puras, como validar um formulário antes de enviar, mas não executa casos de uso que dependem de persistência.
6. **Mapeamento nas bordas:** `contracts` define o formato HTTP. O controlador converte o DTO validado na entrada do caso de uso e converte a saída, ou um `DomainError`, na resposta. Entidades nunca são serializadas direto.

### Sensores

- **Tags do Nx:** `type:core` não depende de nenhuma lib; `type:contracts` só de `type:core`; `type:api-client` só de `type:contracts` e `type:core`.
- **ESLint em `libs/core`:**
  - `no-restricted-imports` bloqueia qualquer import não relativo;
  - também bloqueia `domain` → `application`.
  - Validado com teste negativo.

## Alternativas consideradas

- **Manter o [ADR-0006](0006-libs-core-compartilhadas.md):** não tinha lugar para casos de uso, e chamava de "core" coisas de transporte HTTP.
- **Uma lib por camada (`libs/core/domain` e `libs/core/application`):** fronteiras impostas por tags do Nx, mas mais configuração. Também contraria o pedido de um pacote `core`. A regra de ESLint por pasta dá a mesma garantia com um pacote só.
- **Arquitetura hexagonal sem camada de aplicação explícita:** menos estrutura, mas os casos de uso acabariam espalhados pelos Route Handlers.

## Consequências

- Regra de negócio e casos de uso são testados com Vitest sem banco, sem HTTP e sem UI, usando implementações em memória das portas.
- Toda feature segue a ordem: `domain` → `application` (caso de uso e portas) → `contracts` → adaptadores (repositório, Route Handler) → `api-client` → UI.
- O core não pode usar Zod para validar invariantes; as entidades validam com código próprio e lançam `DomainError`. Validar o formato da entrada HTTP continua sendo papel de `contracts`.
- Este ADR substitui o [ADR-0006](0006-libs-core-compartilhadas.md).
- O banco de dados continua em aberto. Quando for escolhido, os repositórios ficam em `apps/web/src/server/infrastructure`, ou em uma lib `scope:web` se crescerem.
