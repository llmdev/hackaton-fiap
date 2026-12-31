# ADR-0036: E2E com Playwright num projeto `web-e2e`, contra o build de produção e um banco próprio

- **Status:** Proposta
- **Data:** 2026-12-31
- **Decisores:** agente (issue #29), aguardando revisão humana

> Detalha o item 4 do [ADR-0020](0020-deploy-ci-e-ambientes.md) ("Playwright na web, cobrindo o fluxo central"). O resto do ADR-0020 continua valendo.

## Contexto

O ADR-0020 escolheu o Playwright para o E2E do web e o RNF05 dos [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pede ao menos um fluxo principal de ponta a ponta. Faltava decidir onde os testes moram no monorepo, contra qual servidor e qual banco rodam, e como entram no CI sem deixá-lo muito mais lento. Restrições: o pre-commit precisa continuar em cerca de um minuto; as portas 3000 e 8081 são do desenvolvimento; os testes de integração já usam o banco `rotininha_test`; e o `next dev` deixa na pasta `.next` um link simbólico que quebra o cache do build no Windows ([aprendizados](../harness/aprendizados.md)).

## Decisão

1. **Projeto Nx próprio:** `apps/web-e2e` (`@rotininha/web-e2e`), com as tags `scope:web` e `type:e2e`, `implicitDependencies` no `web` e o target `e2e` inferido pelo plugin `@nx/playwright` (`pnpm e2e` ou `pnpm nx e2e web-e2e`). O projeto não importa código do app: as contas do seed que os testes usam ficam espelhadas em `support/seed-accounts.ts`.
2. **Servidor:** o build de produção do Next (`next start`), nunca o `next dev`. O target `e2e` depende de `web:build`, que vem do cache do Nx quando nada mudou. A porta é a 3100 (`E2E_PORT`) e o Playwright nunca reaproveita um servidor que já esteja nela.
3. **Banco:** um banco só dos E2E (`E2E_DATABASE_URL`, padrão `rotininha_test_e2e` no Postgres do `docker-compose.yml`). O `globalSetup` roda os mesmos scripts de `pnpm db:migrate` e `pnpm db:seed` nesse banco antes dos testes, e se recusa a rodar se o nome do banco não terminar em `_e2e`. Os testes entram com as contas do seed e rodam um de cada vez (um banco só).
4. **Navegador:** só o Chromium (headless shell). Seletores por papel e rótulo acessíveis (`getByRole`, `getByLabel`), sem `data-testid` enquanto a tela der um nome acessível.
5. **Onde roda:** no CI, num job `e2e` em paralelo ao job `sensores`, com um Postgres de serviço próprio e o cache dos navegadores do Playwright. O job só instala o navegador e roda os testes quando o `web-e2e` é afetado. Fora do pre-commit e do hook de fim de turno, como os testes de integração; localmente, sob demanda.

## Alternativas consideradas

- **Configuração do Playwright dentro do `apps/web`:** menos um projeto, mas mistura o lint do FSD (todo arquivo do web precisa pertencer a uma camada) com os testes E2E e prende o E2E ao cache dos testes unitários do web.
- **`next dev` como servidor:** sem build, mas compila cada página na primeira visita (testes lentos e instáveis) e cria o link simbólico em `.next/dev` que quebra o cache do build no Windows.
- **Reusar o banco `rotininha_test` dos testes de integração:** os dois apagam os dados, e uma execução local de um derrubaria a do outro.
- **Rodar o E2E no mesmo job dos sensores:** reaproveita o build, mas soma o tempo do Playwright ao CI inteiro; em paralelo, o tempo total fica o do job mais lento.
- **Chromium, Firefox e WebKit:** mais cobertura, porém três downloads e três execuções do mesmo fluxo; o produto não tem nada específico de navegador.

## Consequências

- O fluxo central ganha uma prova de ponta a ponta que roda em todo PR que mexe no web; o primeiro teste é a fumaça "o Responsável entra, cria uma Tarefa e a vê na lista". O fluxo completo (a Criança conclui pela API, o Responsável confirma e o saldo sobe) entra quando a conclusão e a confirmação chegarem na `main` (issue #20).
- Mudar o seed pode quebrar o E2E: as contas em `apps/web-e2e/support/seed-accounts.ts` precisam acompanhar `apps/web/src/server/infrastructure/db/seed.ts`.
- Rodar local exige o banco `rotininha_test_e2e` criado e o Chromium do Playwright instalado (`pnpm exec playwright install --only-shell chromium`).
- Sensors: o job `e2e` do CI; o lint e o typecheck do `web-e2e` entram no `nx affected` do pre-commit e do CI como em qualquer projeto. Teste negativo manual em 2026-12-31: com uma asserção a mais exigindo a Tarefa no período da tarde, o teste falha.
