# ADR-0035: Transação compartilhada por contexto e tabelas de progresso e loja

- **Status:** Proposta
- **Data:** 2026-12-28
- **Decisores:** agente (base comum da onda 3: #20, #21, #22) + revisão humana

## Contexto

O [ADR-0016](0016-postgres-neon-drizzle-e-isolamento-por-familia.md) pede que créditos, débitos e confirmações rodem em transação com chave de idempotência (RN06, RF23). No core, a chave passa por uma porta (`IdempotencyStore.once`) e as escritas da ação passam por outras (`OccurrenceRepository`, `SeedLedger`, `ExchangeRequestRepository`…). Cada adaptador recebia só o `db`, e quem precisava de transação abria a sua: o Livro de Sementes da #18 abre a própria transação e trava a criança. Dentro de outra transação, isso pega uma segunda conexão do pool e espera para sempre o lock da primeira.

Além disso, as leituras de saldo de `requestExchange` e `adjustSeeds` aconteciam fora do lock da criança: duas trocas com chaves diferentes podiam passar do saldo disponível. E as portas de progresso e loja (`SkillDayRepository`, `AchievementRepository`, `RewardRepository`, `ExchangeRequestRepository`, `IdempotencyStore`) ainda não tinham tabela.

## Decisão

1. **Transação por contexto.** `apps/web/src/server/infrastructure/db/transaction.ts` guarda a transação em andamento num `AsyncLocalStorage`:
   - `inTransaction(db, fn, scope?)` entra na transação do contexto, se houver, ou abre uma e roda `fn` dentro dela. Não há savepoint: um erro desfaz a transação inteira.
   - `currentDb(db)` devolve a transação em andamento ou o próprio `db`. Todo repositório que grava (ou lê para decidir uma gravação) usa `currentDb(this.db)`.
   - `lockChild(db, childId, familyId?)` faz `SELECT … FOR NO KEY UPDATE` na linha da criança, uma vez por transação, e confere a Família (`child.not-in-family`). Não é `FOR UPDATE`: gravar uma linha com chave estrangeira para a criança (a chave de idempotência, uma linha do livro) já põe `FOR KEY SHARE` nela, e duas transações pedindo `FOR UPDATE` uma contra o `KEY SHARE` da outra entram em deadlock. O teste de integração pegou esse deadlock; `NO KEY UPDATE` convive com `KEY SHARE` e continua exclusivo entre quem trava a criança.
2. **Ordem dos locks:** chave de idempotência → criança → demais linhas. Ninguém trava a criança antes da chave. Daí três regras, conferidas em tempo de execução por `inIdempotencyKeyTransaction` e `lockChild`, que lançam erro de programação:
   - não chamar `once` dentro de `transactional` (ou `inTransaction`) **com escopo** de criança: a criança viria antes da chave, e um `once` simultâneo da mesma chave daria deadlock (reproduzido pelo QA, `40P01`). Dentro de uma transação sem criança travada, o `once` entra nela;
   - não chamar `once` dentro de outro `once`: a segunda chave viria depois da criança;
   - uma transação nunca trava duas crianças: duas transações travando em ordens diferentes dariam deadlock.
3. **`once(key, action, owner)`.** A porta exige o dono da chave (`familyId` e, quando a ação mexe numa criança, `childId`). O `DrizzleIdempotencyStore` abre a transação, grava a chave com `INSERT … ON CONFLICT DO NOTHING RETURNING` (uma chamada simultânea espera no índice único), trava a criança do dono e roda a ação. Se a ação falhar, a chave some no rollback. O adaptador em memória só anota o dono, para os testes.
4. **Só o helper abre transação.** Regra do ESLint no `apps/web` proíbe `.transaction(` fora de `transaction.ts`.
5. **Tabelas** (migração `0007_progress_and_shop`), todas com `family_id` e cascata com a Família e a Criança:
   - `idempotency_keys` (`key` PK, `child_id` opcional, `created_at`); sem TTL no MVP.
   - `skill_days` (PK `child_id, skill, date`), `achievements` (PK `child_id, key`, com `key = achievementKey(badge)` e o `badge` em jsonb).
   - `rewards` (com `archived_at`) e `exchange_requests` (único `child_id, request_key`; índice `family_id, status`; `reward_id` sem FK, porque o Pedido copia nome e custo).
   - Índice `occurrences (family_id, status)` para a fila "Aguardando confirmação".
   - Chave estrangeira composta `(child_id, family_id)` → `children (id, family_id)` em `idempotency_keys`, `skill_days`, `achievements` e `exchange_requests`, com o índice único `children_id_family_id_unique`: o banco garante que a Criança da linha é da Família da linha. O drizzle-kit gerou o `UNIQUE` depois das chaves que dependem dele; na `0007`, ainda não aplicada em lugar nenhum, a linha foi movida para antes delas.
6. **Repositórios existentes.** O `DrizzleSeedLedger` deixa de abrir a própria transação e usa `inTransaction` com a criança no escopo; dentro do `once`, entra na transação dele com a criança já travada. Ocorrência, Escolha, Tarefa (`saveMany`), Criança (`delete`) e Família (`save`) usam `currentDb`/`inTransaction`. As ações do Meu dia (`choose`, `reorder`) gravam e releem numa transação com a criança travada.
7. **Composição.** As portas novas entram em `createServer`; `HelpRequests` é um stub (`noHelpRequests`) até a #25. O servidor expõe `transactional(fn, scope?)` para seções que juntam casos de uso numa transação só.
8. **API:** o `problemSchema` aceita `remainingSeconds` e o route-kit repassa o valor de `MinimumTimeNotReachedError` (CA-001-22). O mobile gera a chave dos pedidos com `newRequestKey` (`apps/mobile/src/shared/lib/request-key.ts`).

## Alternativas consideradas

- **Passar `tx` explicitamente pelas portas:** o core teria de conhecer transação, contra o [ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md).
- **Unit of Work como porta do core:** deixaria a transação visível nos casos de uso; o `once` já delimita a unidade atômica.
- **Savepoint em toda transação aninhada:** permitiria desfazer só a parte interna, mas nenhum caso de uso precisa disso e esconderia o aninhamento.
- **Conferir a Família da Criança em cada repositório com uma leitura a mais:** a chave composta faz isso no banco, sem consulta extra. O [ADR-0029](0029-persistencia-de-tarefas-ocorrencias-e-escolhas.md) tinha deixado essa chave de fora pelo índice único extra; aqui ele compensa.
- **Isolamento `serializable`:** resolveria o saldo sem lock explícito, mas com novas tentativas por falha de serialização em todo caso de uso.

## Consequências

- Um repositório que usar `this.db` direto numa gravação sai da transação: revisar no code review e preferir `currentDb`.
- O `AsyncLocalStorage` só segue a cadeia de `await` no Node. Não usar em callbacks que o Better Auth chama por conta própria.
- A tabela `idempotency_keys` cresce sem limite; uma limpeza por idade fica para depois do MVP.
- Sensores: `apps/web/sensors/transaction-boundary.spec.ts` (teste negativo da regra do ESLint) e `apps/web/src/server/infrastructure/idempotency.integration.spec.ts` (chave simultânea, falha que libera a chave, criança serializada, `seeds.add` dentro do `once`, deadlock de duas chaves da mesma criança, e as três regras de ordem dos locks). Os repositórios novos estão em `repositories.integration.spec.ts`.
