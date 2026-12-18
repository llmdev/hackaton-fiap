# Pasta vazia de propósito

O Next.js procura `pages/` e `app/` primeiro na raiz do projeto e só depois em `src/`. Esta pasta vazia na raiz faz o Next **ignorar** `src/pages`, que é a camada `pages` do Feature-Sliced Design, e não um Pages Router.

- As rotas ficam em `apps/web/app` (App Router) e só compõem `src/pages` e `src/providers`.
- Não crie arquivos `.tsx`/`.ts` aqui: eles virariam rotas do Pages Router.

Decisão: [ADR-0025](../../../docs/adr/0025-roteador-do-web-na-raiz-do-projeto.md).
