# @rotininha/ui-web

Componentes React DOM do design system Rotininha ([ADR-0014](../../docs/adr/0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md)).

- Estilo com CSS Modules e **só** variáveis do design system (`var(--primary)`, `var(--space-4)`), que o app injeta com `toCss()` de `@rotininha/design-tokens`. O Stylelint barra cor literal em `.css`.
- Componentes de apresentação: recebem dados e callbacks por props; nada de `next`, API ou regra de negócio.
- Nomes e props seguem os componentes de referência do DS (artifact "Rotininha", aba Componentes), para o `ui-mobile` repetir a mesma API.
- `src/lib/icon/icons.json` é uma cópia sem edição do `components/src/icons.json` do design system: mudanças nascem lá.

| Componente | Uso |
|---|---|
| `Button` | ações; `primary` é a ação principal, uma por tela |
| `TextField` | campo com rótulo visível, dica e erro ligados por `aria-describedby` |
| `Notice` | aviso `info`, `success`, `attention` ou `danger` (só erro de sistema/formulário) |
| `Card` | painel com superfície e borda leve |
| `Icon`, `Logo` | ícones e marca do DS, com a cor do tema |

Testes: `pnpm nx test ui-web` (Testing Library + Vitest com jsdom, ADR-0023).
