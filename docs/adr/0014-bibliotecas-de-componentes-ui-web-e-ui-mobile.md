# ADR-0014: Bibliotecas de componentes ui-web e ui-mobile

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time (decidiu os dois tipos de componentes de UI em 2026-12-10); nomes, tags e regras de dependência propostos pelo agente

## Contexto

O [ADR-0005](0005-design-system-somente-tokens-compartilhados.md) define que web e mobile compartilham só os tokens e que cada plataforma tem seus próprios componentes. Faltava dizer **onde** esses componentes ficam. Se ficarem espalhados dentro de `apps/web` e `apps/mobile`, não há um lugar óbvio para reutilizar nem para revisar contra o design system. Agentes acabariam recriando o mesmo botão em várias telas.

## Decisão

Há **dois tipos de componentes de UI**, cada um numa lib própria:

| Lib | Pacote | Tags | Tecnologia |
|---|---|---|---|
| `libs/ui-web` | `@rotininha/ui-web` | `scope:web`, `type:ui` | React DOM + CSS Modules ([ADR-0010](0010-estilizacao-inicial-css-modules-e-stylesheet.md)) |
| `libs/ui-mobile` | `@rotininha/ui-mobile` | `scope:mobile`, `type:ui` | React Native + `StyleSheet` |

Regras:

1. **Os dois usam os tokens do design system** de `@rotininha/design-tokens` ([ADR-0011](0011-tokens-gerados-do-design-system-rotininha.md)):
   - `ui-web` usa as variáveis CSS (`var(--primary)`, `var(--space-4)`…);
   - `ui-mobile` usa `useTheme()`.
   - Nenhum valor visual literal.
2. **Componentes de apresentação:** recebem dados e callbacks por props. Não buscam dados, não chamam API nem casos de uso e não contêm regra de negócio ([ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md)).
3. **Dependências permitidas:** `type:ui` só importa `type:tokens`. As tags `scope:web` e `scope:mobile` impedem que `ui-web` e `ui-mobile` se importem.
4. **Sem framework de app:**
   - `ui-web` não importa `next` e funciona em qualquer app React;
   - `ui-mobile` não importa `expo-router`.
   - Recursos do framework (carregar fontes, navegação, `next/link`) ficam no app ou entram por props.
5. **Mesmos nomes e mesma API nas duas plataformas** sempre que o componente existir nas duas. Os componentes de referência do design system definem esses nomes: `Button`, `TaskCard`, `StatusTag`, `SeedChip` etc. O comportamento segue a plataforma.
6. **Processo:** todo componente novo nasce de um plano feito com a skill `frontend-design` ([ADR-0013](0013-interfaces-com-a-skill-frontend-design.md)), usando o componente de referência do DS como base.
7. **Telas e páginas** continuam nos apps (`apps/web/src/app`, `apps/mobile/src/app`). Elas compõem componentes das libs de UI.

## Alternativas consideradas

- **Componentes dentro de cada app** (`apps/*/src/components`): menos libs, mas o reuso é difícil e a fronteira com as telas fica nebulosa.
- **Uma lib universal (React Native Web ou Tamagui):** foi descartada pelo [ADR-0005](0005-design-system-somente-tokens-compartilhados.md).
- **Usar o `bundle.js` do design system:** é React DOM com CSS global e não funciona no mobile. Continua apenas como referência visual.

## Consequências

- As libs serão criadas com o gerador do Nx quando o primeiro componente for necessário, com as tags acima:
  - `ui-web`: `@nx/react:lib`;
  - `ui-mobile`: `@nx/expo:lib` ou `@nx/react-native:lib`.
- O `ThemeProvider`, o `useTheme` e o registro de fontes, hoje em `apps/mobile/src/theme`, vão para `ui-mobile` quando ela for criada. O carregamento de fontes do Next (`next/font`) fica em `apps/web`.
- A regra de dependência `type:ui` → `type:tokens` já está no ESLint e passa a valer quando as libs existirem.
- Testes de componente continuam em aberto (ver `docs/ARQUITETURA.md`).
