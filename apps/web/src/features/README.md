# features (FSD)

Ações do usuário (ex.: confirmar tarefa), uma *slice* por ação: `src/features/<acao>/{ui,model,api}` com `index.ts` público.
Chamam casos de uso de `libs/core` por Server Action (raiz de composição em `src/server`). Podem importar `entities` e `shared`.
Vazia até a primeira feature ([ADR-0019](../../../../docs/adr/0019-feature-sliced-design-na-ui-dos-apps.md)).
