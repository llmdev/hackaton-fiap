# entities (FSD)

Apresentação de uma entidade do `core` (ex.: cartão de tarefa, avatar da criança), **sem regra de negócio**: ela fica em `libs/core`.
Uma *slice* por entidade, com `index.ts` público. Só importa `shared`.
Entidades: `child` (#15), `family` e `guardian` (#28) ([ADR-0019](../../../../docs/adr/0019-feature-sliced-design-na-ui-dos-apps.md)).
