# ADR-0019: Feature-Sliced Design na UI dos apps

- **Status:** Aceita
- **Data:** 2026-12-14
- **Decisores:** time (decidiu no grilling e aceitou em 2026-12-14), redigido por agente

> No web, o roteador do App Router fica em `apps/web/app`, e não em `src/app`, porque `src/pages` colide com o Pages Router do Next.js ([ADR-0025](0025-roteador-do-web-na-raiz-do-projeto.md)).

## Contexto

Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem Clean Architecture e "modularização (feature sliced design)". O [ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md) já põe entidades, regras e casos de uso em `libs/core`. O Feature-Sliced Design (FSD) também tem uma camada `entities`. Sem uma regra, as regras de negócio poderiam acabar duplicadas nas telas.

## Decisão

1. **FSD só na camada de UI de cada app** (`apps/web/src` e `apps/mobile/src`), com as camadas `app`, `pages`, `widgets`, `features`, `entities` e `shared`.
2. **O `core` fica intocado:** domínio e casos de uso continuam em `libs/core` (ADR-0012).
3. **`entities` do FSD é só apresentação:** componentes e formatação de uma entidade do `core`, sem regra de negócio.
4. **`features` do FSD** são ações do usuário (ex.: confirmar tarefa) que chamam casos de uso via Server Action ou `api-client`.
5. **Regra de dependência do FSD:** uma camada só importa camadas abaixo dela, e uma *slice* não importa outra da mesma camada.
6. **Componentes reutilizáveis** do design system continuam em `libs/ui-web` e `libs/ui-mobile` ([ADR-0014](0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md)).
7. **Rotas:** no Next.js, `src/app` continua sendo o roteador do App Router e só compõe `pages`. No Expo, o mesmo vale para o Expo Router.

## Alternativas consideradas

- **FSD em todo o projeto, incluindo o domínio:** substituiria o ADR-0012 e espalharia regra de negócio pelos apps.
- **Sem metodologia de pastas nos apps:** não atende o requisito de modularização do TCC.

## Consequências

- Complementa o ADR-0012 sem substituí-lo.
- Os apps ganham uma estrutura previsível por funcionalidade.
- A pasta `src/app` do Next.js tem um nome que colide com a camada `app` do FSD. A camada `app` do FSD (providers e estilos globais) precisa de outro nome no web, a definir na primeira feature.
- Sensors planejados: regra de lint para as importações entre camadas do FSD (por exemplo, `eslint-plugin-boundaries` ou o Steiger).
