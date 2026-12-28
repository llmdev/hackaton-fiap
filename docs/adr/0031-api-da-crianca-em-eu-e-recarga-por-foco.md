# ADR-0031: API da Criança em /api/eu, kit de Route Handler e recarga por foco

- **Status:** Proposta
- **Data:** 2026-12-28
- **Decisores:** agente (issue #18), aguardando revisão humana

## Contexto

A issue #18 é a primeira fatia de ponta a ponta do app da Criança: o "Meu dia" (RF11) e o "Eu escolho" (RF13). O mobile só fala com o web por HTTP ([ADR-0003](0003-web-e-backend-nextjs.md)), e a sessão da Criança só vale com o Aparelho vinculado ([ADR-0030](0030-sessao-da-crianca-aparelho-vinculado-e-padrao.md)). Faltava decidir:
- onde ficam as rotas que agem "como a Criança da sessão", sem receber o id dela na URL;
- como os Route Handlers repetem sessão, validação e problem+json sem copiar código entre contextos;
- como a tela se atualiza quando o Responsável muda uma Tarefa no web (RNF01), sem tempo real ([ADR-0021](0021-erros-problem-json-e-atualizacao-por-polling.md));
- como a Criança muda a ordem das Tarefas de forma acessível;
- qual atividade fica em destaque, já que a spec não define horários para manhã, tarde e noite.

## Decisão

1. **Prefixo `/api/eu`** para o que a Criança faz sobre si mesma: `GET /api/eu/dia`, `POST /api/eu/escolhas/:id` e `POST /api/eu/ordem`. A Criança vem sempre do `Actor` da sessão, nunca da URL. O core recusa outro papel com `access.child-only` (403); o Responsável usa `getChildDayUseCase`, que recebe o id da Criança e confere a Família.
2. **Kit de Route Handler** em `apps/web/src/server/http/route-kit.ts` (criado no #17): `withActor` (sessão ou 401), `withDomainErrors` (código do core em problem+json), `parseBody` (corpo pelos contracts ou 422 `request.invalid`), `NO_STORE` e `statusOf` (`*.not-found` e `child.not-in-family` → 404; `access.*` e `device.not-linked` → 403; o resto → 422). Cada contexto tem um arquivo em `server/http/` que só monta respostas com esses blocos; os Route Handlers em `app/api` só chamam esse arquivo.
3. **As ações devolvem o dia atualizado** (`MyDayResponse`): a tela troca o estado pela resposta, sem um segundo pedido. Tudo com `cache-control: no-store`.
4. **`libs/api-client` por módulos de contexto** sobre um transporte comum (`http.request`, `http.getJson`): `my-day-api.ts` entra com um spread próprio em `createApiClient`, numa linha só, para issues paralelas não disputarem o mesmo trecho.
5. **Recarga por foco, sem polling:** o hook `useFocusRefresh` do mobile recarrega ao ganhar foco na navegação, quando o app volta ao primeiro plano (`AppState` `active`) e no puxar para atualizar. A Tarefa criada no web aparece ao atualizar (RNF01). 401 leva de volta à porta de entrada (`useAccess().refresh()`).
6. **Subir e descer em vez de arrastar:** a Criança muda a ordem um lugar por vez entre as Tarefas que aparecem hoje no período (`reorderMyTaskUseCase`). Os botões têm `accessibilityActions` (`increment`/`decrement`) para o leitor de tela. Tarefas do período que não acontecem hoje mantêm o lugar relativo; a Tarefa com horário e o vizinho com horário ficam fixos (CA-001-20).
7. **Destaque e período do dia no core** (`domain/occurrence/rules/day-view.ts`): em andamento ou pausada > Pendente cujo horário contém agora > primeira Pendente do período atual ou seguinte. A tarde começa às 12:00 e a noite às 18:00 (horário de São Paulo); os limites servem só para o destaque e o "Agora" da linha do tempo, não mudam regra de Ocorrência.
8. **Ícones no `libs/design-tokens`** (`src/lib/icons.ts`: `iconPaths`, `IconName`, `iconNames`): o desenho dos 24 ícones do DS passa a ser compartilhado; `ui-web` e `ui-mobile` (por `SvgXml` do `react-native-svg`) só os renderizam.

## Alternativas consideradas

- **`/api/criancas/:id/dia` para a Criança:** obrigaria a conferir que o id da URL é o da sessão em cada rota; o prefixo `/eu` deixa isso impossível de errar.
- **Polling no Meu dia:** gasta bateria e pedidos para algo que muda poucas vezes por dia; o ADR-0021 reserva polling para chat e alertas.
- **Arrastar para reordenar:** não funciona bem com leitor de tela nem para crianças com dificuldade motora, e exigiria uma biblioteca de gestos nova.
- **Ícones copiados em cada lib de UI:** duas cópias do mesmo desenho divergem; o `design-tokens` já é a fonte do DS e pode ser importado pelas duas.

## Consequências

- Novas ações da Criança (Começar, Terminei, ajuda) entram em `/api/eu/*` com o mesmo kit e o mesmo formato de resposta.
- Mudar o limite dos períodos é só trocar `AFTERNOON_STARTS` e `EVENING_STARTS`, com os testes de `day-view.spec.ts`.
- Sensores: `day-view.spec.ts`, `get-child-day.spec.ts` e `my-tasks.spec.ts` no core; `server/http/my-day.spec.ts` (401, 403, 404, 422); `my-day-api.spec.ts`; `my-day.integration.spec.ts` (ponta a ponta contra o Postgres); testes de componente das telas do mobile.
