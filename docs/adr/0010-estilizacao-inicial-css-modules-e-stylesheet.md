# ADR-0010: Estilização inicial com CSS Modules na web e StyleSheet no mobile

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** agente, aceita pelo time em 2026-12-10

## Contexto

Os geradores do Nx exigem uma escolha de estilo para o app Next.js. A escolha entre Tailwind/NativeWind e outras abordagens estava em aberto, e não queríamos travá-la. Pelo [ADR-0005](0005-design-system-somente-tokens-compartilhados.md), qualquer abordagem precisa consumir os tokens de `libs/design-tokens`.

## Decisão

Até uma decisão definitiva:

- **Web:** CSS Modules (`*.module.css`). Os tokens viram variáveis CSS (`toCssRootBlock()` injetado no `layout.tsx`), e o CSS usa apenas `var(--color-*)`, `var(--spacing-*)` etc.
- **Mobile:** `StyleSheet.create` do React Native, com valores de `nativeTheme`.

## Alternativas consideradas

- **Tailwind + NativeWind com preset gerado dos tokens:** produtividade alta e vocabulário igual nas duas plataformas, mas adiciona configuração e dependências. Continua sendo uma opção para substituir este ADR.

## Consequências

- Nenhuma dependência extra de estilo.
- Migrar para Tailwind/NativeWind depois é simples, porque os componentes já usam só tokens.
- O ESLint não analisa arquivos `.css`: cores literais em CSS ainda **não** são detectadas. Sensor planejado: Stylelint com regra que só aceita `var(--...)` para cores.
