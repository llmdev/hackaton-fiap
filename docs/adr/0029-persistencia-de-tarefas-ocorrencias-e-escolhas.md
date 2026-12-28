# ADR-0029: Persistência de Tarefas, Ocorrências e Escolhas

- **Status:** Proposta
- **Data:** 2026-12-21
- **Decisores:** agente (issue #16) + revisão humana

## Contexto

O core já modela Tarefa, Ocorrência e Escolha ([spec 001](../features/001-regras-de-tarefas-e-gamificacao.md)) com regras provadas em teste: editar muda só o futuro (CA-001-02) porque a Tarefa guarda **revisões**; recorrência, tempo da tarefa e forma de confirmação são **uniões discriminadas**; a Ocorrência tem **histórico** de eventos e id natural `taskId@data` (RN06). A issue #16 liga isso ao Postgres ([ADR-0016](0016-postgres-neon-drizzle-e-isolamento-por-familia.md)).

As portas `TaskRepository`, `ChoiceRepository` e `OccurrenceRepository` foram desenhadas sem `familyId` (o core carrega e confere `task.familyId` em `findFamilyTask`), enquanto o ADR-0016 pede `family_id` em toda tabela de dados de uma Família e repositórios filtrados por ele. Mudar a assinatura das portas mexeria em casos de uso que outras issues em paralelo usam.

## Decisão

1. **Três tabelas** em `apps/web/src/server/infrastructure/db/schema.ts`, bloco "Tarefas": `tasks`, `occurrences` e `choices`, todas com `family_id` (FK para `families`, cascata) e `child_id` (FK para `children`, cascata). `occurrences.task_id` referencia `tasks` em cascata.
2. **jsonb no formato do core** para o que é lista ou união: `tasks.revisions` (`TaskRevision[]`), `occurrences.confirmation`, `schedule`, `timing` e `history`, e `choices.task_ids`. Os tipos entram no Drizzle por `$type<…>()`. Datas do calendário são `text` (`AAAA-MM-DD`); no histórico, o instante vai como texto ISO e o repositório converte para `Date`.
3. **Portas sem `familyId`, gravação conferida pela Família.** As leituras seguem a porta (por id ou por criança) e o core descarta o que não é da Família do `Actor`. As gravações são `insert … on conflict do update` com `setWhere` na Família (Tarefa: mesma Família e mesma Criança; Ocorrência: mesma Família; Escolha: mesma Criança, com a Família lida da tabela `children`). O mesmo id em outra Família não sobrescreve nada: o repositório lança erro.
4. **Ocorrência idempotente:** `create` é `insert … on conflict do nothing` sobre o id `taskId@data`; abrir duas vezes não apaga o estado.
5. **`saveMany` em transação**, para "para todas as crianças" (CA-001-03) e a reordenação gravarem tudo ou nada.
6. **Casos de uso com `Actor`** em `libs/core/src/application/task/use-cases/manage-tasks.ts` envolvem os casos de uso por Família (que não mudam) e conferem a permissão (`assertCanManage(actor, 'task', …)`).

## Alternativas consideradas

- **Tabelas normalizadas para revisões, etapas e histórico:** mais colunas consultáveis, mas cada leitura precisaria remontar as uniões do core e nenhuma consulta do MVP filtra por dentro delas.
- **Acrescentar `familyId` às portas de Tarefa:** alinha com `ChildRepository`, mas muda assinaturas usadas pelos casos de uso existentes e por issues em paralelo. Fica como evolução possível, sem mudar o banco.
- **Chave estrangeira composta `(child_id, family_id)`:** garantiria no banco que a Criança é da Família da Tarefa. Hoje o caso de uso confere pela `ChildDirectory`; a chave exigiria um índice único extra em `children`.

## Consequências

- Mudar a forma de uma união do core passa a exigir cuidado com dados já gravados em jsonb (migração de dados, não só de schema).
- Excluir uma Criança apaga Tarefas, Ocorrências e Escolhas dela pela cascata (CA-002-09).
- Sensores: `apps/web/src/server/tasks.integration.spec.ts` (isolamento por Família nas gravações, cascata, Ocorrência idempotente, revisões) e o teste de `children.integration.spec.ts` que exige FK em cascata para toda coluna `child_id`. `manage-tasks.spec.ts` cobre CA-002-07 e CA-002-08 no core.
