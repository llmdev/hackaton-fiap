# ADR-0026: CI roda uma vez por mudança, no pull request e no push da main

- **Status:** Proposta
- **Data:** 2026-12-21
- **Decisores:** time (pediu a mudança), redigido por agente

> Refina o item 5 do [ADR-0020](0020-deploy-ci-e-ambientes.md) ("CI no GitHub Actions, em todo push e PR"). O resto do ADR-0020 continua valendo.

## Contexto

O workflow `.github/workflows/ci.yml` disparava em `push` (qualquer branch) e em `pull_request` para a `main`. Cada push numa branch com PR aberto rodava os sensores duas vezes, com o mesmo código: uma pelo evento `push` e outra pelo `pull_request`. O `concurrency` não junta as duas, porque o `github.ref` de cada uma é diferente (`refs/heads/<branch>` e `refs/pull/<n>/merge`). O resultado era o dobro de minutos de Actions e duas verificações iguais no PR.

## Decisão

1. O CI dispara em `pull_request` para a `main`. Cada push na branch de um PR aberto roda de novo, sobre o merge com a `main`.
2. O CI dispara em `push` **só na `main`**, depois do merge. Esse run é a base que o `nrwl/nx-set-shas` usa no `nx affected` dos próximos PRs.
3. Push numa branch sem PR não roda o CI: o pre-commit já roda os mesmos sensores localmente ([ADR-0007](0007-harness-engineering-guides-e-sensors.md)).

## Alternativas consideradas

- **Só `pull_request`:** a `main` deixaria de ter um run verde próprio, e o `nx-set-shas` perderia a base do `nx affected`.
- **Só `push`:** o CI não rodaria sobre o merge com a `main`, e a proteção da branch perderia a verificação do PR.
- **Manter os dois e cancelar o duplicado por `concurrency`:** os `ref` diferem, então seria preciso um grupo artificial por SHA, mais frágil que filtrar o gatilho.

## Consequências

- Uma única verificação "sensores" por push num PR, e metade dos minutos de Actions.
- Quem quer o CI numa branch precisa abrir o PR (pode ser rascunho).
- O RNF04 (pipeline acionado em push e PR) continua atendido: há CI no PR e no push da `main`.
- Sensor: o próprio `ci.yml`; a proteção da `main` continua exigindo o job "sensores".
