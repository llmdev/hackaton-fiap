# ADR-0022: Preferências de acessibilidade persistidas por criança no servidor

- **Status:** Aceita
- **Data:** 2026-12-16
- **Decisores:** time (decidiu no grilling de 2026-12-16), redigido por agente

## Contexto

A persistência das preferências de acessibilidade por criança estava em "Decisões em aberto". Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem preferências configuradas por criança e reaplicadas automaticamente em novos acessos (RN09, RF09, RNF03). O design system tem vários temas e paletas ([ADR-0011](0011-tokens-gerados-do-design-system-rotininha.md)).

## Decisão

1. As **Preferências de acessibilidade** de cada Criança ficam **no servidor**, ligadas a ela, e não no aparelho.
2. O app mobile as carrega a cada entrada da Criança e as aplica pelo tema (`ThemeProvider`), em qualquer Aparelho vinculado.
3. **Itens:** tamanho da fonte em 4 níveis, somados à escala do sistema; contraste padrão ou alto; tema claro ou escuro; paleta do design system; fonte para dislexia; modo simples; movimento reduzido; som; "Entrar sem desenho".
4. **Quem altera:** o Responsável altera todas, no web. A Criança altera só a paleta e o som, no app. A regra fica no `core`.
5. As preferências dos **Responsáveis** no web não são persistidas no servidor: ficam no navegador e seguem o sistema.

## Alternativas consideradas

- **Guardar no aparelho (AsyncStorage):** não reaplica em outro aparelho e o Responsável não consegue configurar pelo web.
- **Criança altera tudo:** mais autonomia, mas o Responsável perde o controle de ajustes pensados para necessidades específicas.

## Consequências

- O tema do app depende de uma chamada à API após a entrada. Enquanto ela não volta, vale o último valor guardado em cache.
- Fonte para dislexia e alto contraste exigem que os tokens e as fontes do DS cubram essas variações. Se não cobrirem, isso vira trabalho no design system.
- Sensors: testes do `core` para quem pode alterar o quê, e teste de integração de persistência e leitura.
- Esta decisão fecha "Persistência das preferências de acessibilidade por criança" em `docs/ARQUITETURA.md`.
