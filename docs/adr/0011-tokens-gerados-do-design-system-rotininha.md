# ADR-0011: Tokens gerados a partir do design system Rotininha

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time (pediu a troca e aceitou em 2026-12-10); detalhes de implementação propostos pelo agente

## Contexto

O [ADR-0005](0005-design-system-somente-tokens-compartilhados.md) define que web e mobile compartilham só os tokens. Os primeiros valores de `libs/design-tokens` foram inventados pelo agente, como placeholder. O time já tinha um design system pronto: o artifact **"Rotininha"** (tipo Design System) no claude.ai, com `tokens.json`, guia de uso, fontes e componentes de referência.

Esse design system tem:

- 8 temas de cor (Sol, Mar e Bosque, cada um claro e escuro, mais alto contraste claro e escuro), escolhidos por criança;
- 3 famílias de fonte (Poppins, Nunito e Lexend) e escalas de espaço, raio, tamanho e sombra;
- regras de acessibilidade: contraste mínimo, 4 níveis de fonte e fonte facilitada para dislexia.

O próprio guia recomenda usar o `tokens.json` como fonte única.

## Decisão

1. **Fonte única:** `libs/design-tokens/src/tokens.json` é uma cópia sem edição do `project/tokens.json` do artifact. Ninguém edita valores à mão no repositório; mudanças nascem no design system.
2. **Geração:** `pnpm nx run design-tokens:generate` transforma o JSON em `src/lib/generated.ts`, com valores tipados por tema (`colorsByTheme`, `ThemeId`, `typeStyles` etc.) e com o uso de cada token.
3. **Nomes iguais aos do DS:** na web, as variáveis CSS têm os nomes do design system (`--primary`, `--ink`, `--space-5`, `--radius-md`). Assim o CSS dos componentes de referência funciona sem tradução.
4. **Temas em tempo de execução:**
   - **Web:** `toCss()` gera um bloco por tema em `[data-theme="…"]`, mais `data-font-size` e `data-font="leitura"`.
   - **Mobile:** `createNativeTheme({ themeId, fontScale, reading })`, servido por um `ThemeProvider` com contexto React.
5. **Fontes:**
   - **Poppins:** os `.ttf` do DS ficam em `libs/design-tokens/fonts`, exportados como `@rotininha/design-tokens/fonts/*`.
   - **Nunito e Lexend:** na web via `next/font/google`, no mobile via `@expo-google-fonts`, importando só os pesos usados.
6. **Sensores** em `tokens.spec.ts`:
   - `generated.ts` precisa bater com o `tokens.json`;
   - todos os pares de texto e controle prometidos pelo guia precisam ter contraste ≥ 4.5:1 (texto) ou ≥ 3:1 (bordas e foco), nos 8 temas.

Este ADR substitui os nomes de variável citados no [ADR-0010](0010-estilizacao-inicial-css-modules-e-stylesheet.md) (`--color-*`, `toCssRootBlock()`, `nativeTheme`). A escolha de CSS Modules e StyleSheet continua valendo.

## Alternativas consideradas

- **Manter valores escritos à mão em TS:** é simples, mas o código se afasta do DS sem que ninguém perceba.
- **Ler o JSON em tempo de execução:** não gera tipos (`ThemeId`, `ColorName`), e os erros só aparecem em produção.
- **Style Dictionary:** é a ferramenta padrão de mercado, mas é dependência e configuração demais para um único JSON.

## Consequências

- Atualizar o DS virou três passos: copiar o `tokens.json`, rodar `generate` e rodar os testes. Se algum tema quebrar o contraste, o teste falha.
- Cores, espaços e fontes passam a ter tipos, e um token com nome errado não compila.
- O mobile carrega fontes antes da primeira tela (`useFonts`).
- Ainda **não** há persistência da preferência de tema por criança: o tema é fixo em `sol` até existir perfil.
- Os componentes do DS (`bundle.js`) **não** foram importados; eles são referência visual, e cada plataforma implementa os seus (ADR-0005).
