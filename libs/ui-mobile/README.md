# @rotininha/ui-mobile

Componentes React Native do design system Rotininha ([ADR-0014](../../docs/adr/0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md)). São só apresentação: recebem dados e callbacks por props, usam apenas tokens de `@rotininha/design-tokens` via `useTheme()` e não importam `expo-router` nem o app.

| Exporta | O que é |
|---|---|
| `ThemeProvider`, `useTheme`, `useThemedStyles` | tema do DS (cores, espaços, raios, tamanhos, texto) com escala de fonte e fonte facilitada |
| `strokeWidth`, `SCRIM_OPACITY`, `DISABLED_OPACITY` | medidas derivadas dos tokens |
| `useReduceMotion` | `true` quando o aparelho pede menos movimento |
| `Button` | botão `primary`, `secondary` ou `quiet`, nos tamanhos `sm`, `md` e `kid` (64 px) |
| `MenuButton` | botão hambúrguer do cabeçalho, com contador de avisos |
| `Drawer`, `DrawerItem` | gaveta lateral de navegação e seus itens (atual, com contador ou "Em breve") |

Testes: `pnpm nx test ui-mobile` (Testing Library sobre o React Native real, com o plugin `vitest-native`; ver ADR-0023).
