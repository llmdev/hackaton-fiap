# ADR-0032: Livro de Sementes no Postgres

- **Status:** Proposta
- **Data:** 2026-12-28
- **Decisores:** agente (issue #18), aguardando revisão humana

## Contexto

O core já tem o Livro de Sementes (`SeedEntry`: créditos de Ocorrência, Ajustes, Brindes e débitos de troca) e a porta `SeedLedger`, mas nenhuma tabela. O "Meu dia" mostra o saldo de sementes, então a #18 precisou gravar o livro. A porta pede que o crédito de uma Ocorrência entre uma vez só e que as escritas de uma mesma Criança sejam serializadas, para o saldo não ficar negativo com dois débitos ao mesmo tempo.

## Decisão

1. **Tabela `seed_entries`** no bloco "Livro de Sementes" do schema: `id` (chave primária), `family_id` (FK para `families`, cascata), `child_id` (FK para `children`, cascata), `kind`, `seeds` (inteiro positivo, o sinal sai do tipo no core), `at` e `details` (jsonb com o que é próprio de cada tipo, no formato do core, com instantes em texto ISO). Índice por `child_id`.
2. **O saldo não é guardado:** é a soma do livro, calculada no core (`seedBalance`). O livro só cresce; corrigir é lançar um Ajuste.
3. **`DrizzleSeedLedger`:** `add` é `insert … on conflict do nothing` (o crédito de uma Ocorrência tem id `occurrence:<id>`, então creditar de novo não duplica); `save` só atualiza `details` (o aviso visto do Brinde) da mesma Família e Criança.
4. **Escrita serializada e conferida pela Família:** toda escrita abre uma transação com `SELECT … FOR UPDATE` na linha da Criança em `children`, e recusa a linha se a Família dela não for a da entrada.
5. **Migração** `0005_seed_ledger`, gerada pelo drizzle-kit.

## Alternativas consideradas

- **Uma coluna por campo de cada tipo:** muitas colunas nulas e nenhuma consulta do MVP filtra por elas; o jsonb segue o padrão das Tarefas ([ADR-0029](0029-persistencia-de-tarefas-ocorrencias-e-escolhas.md)).
- **Coluna de saldo em `children`:** rápida de ler, mas duplica o que o livro já diz e pode divergir dele.
- **Bloqueio consultivo (`pg_advisory_xact_lock`):** funciona, mas o `FOR UPDATE` na linha da Criança já confere a Família na mesma leitura.

## Consequências

- Excluir uma Criança apaga o livro dela pela cascata (CA-002-09); o teste de `children.integration.spec.ts` já exige cascata em toda coluna `child_id`.
- Enquanto não existe a transação compartilhada da `IdempotencyStore`, o bloqueio vale só para a própria escrita do livro; quando ela chegar (onda 3), a ação e a linha do livro passam a gravar juntas na mesma transação.
- Sensores: `my-day.integration.spec.ts` (crédito idempotente, Brinde visto, Família errada recusada, saldo no Meu dia, cascata) e o seed com sementes fictícias.
