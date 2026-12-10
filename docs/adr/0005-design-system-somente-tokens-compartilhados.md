# ADR-0005: Design system compartilha apenas tokens

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha

## Contexto

Web (DOM/CSS) e mobile (React Native) não compartilham primitivas de interface. As opções avaliadas foram: componentes universais (Tamagui, gluestack com react-native-web), componentes separados com a mesma API, ou compartilhar apenas os tokens.

## Decisão

- Existe uma única fonte de verdade de design: **`libs/design-tokens`**, em TypeScript puro, sem dependência de React, DOM ou React Native.
- Ela exporta cores, espaçamento, tipografia, raios, sombras e breakpoints, além de adaptadores para cada plataforma (por exemplo, variáveis CSS ou preset do Tailwind para a web e objetos de tema para o mobile).
- Cada app tem **seus próprios componentes**, implementados com as ferramentas nativas da plataforma, sempre consumindo os tokens.
- **Nenhum valor visual literal** (cor hex, tamanho em px fora da escala, fonte) em componentes: sempre um token.

## Alternativas consideradas

- **Componentes universais com react-native-web:** um só código, mas atrito com SSR e App Router no Next.js e visual de app nativo na web.
- **Componentes separados com API idêntica:** mais consistência, mas o dobro de componentes para manter num hackaton.

## Consequências

- Os dois apps podem divergir em componentes; a consistência visual vem dos tokens.
- Mudar uma cor ou espaçamento é feito em um único lugar.
- Sensor planejado: regra de lint que proíbe cores hex e valores numéricos de estilo fora dos tokens em `apps/*` e `libs/ui-*`, com mensagem que diz qual token usar.
