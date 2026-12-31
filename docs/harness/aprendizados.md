# Aprendizados do harness

Registro de erros de agentes (ou de humanos) que o harness deveria ter evitado, e do que foi feito para que não se repitam. Leia antes de começar uma tarefa.

Formato de cada entrada:

```
## AAAA-MM-DD — título curto
- **O que aconteceu:**
- **Por que o harness não pegou:**
- **Guide criado ou ajustado:**
- **Sensor criado ou ajustado:**
```

---

## 2026-12-10 — Regra de tokens nunca disparava

- **O que aconteceu:** a regra que proíbe cores literais usava `files: ['apps/**']` no `eslint.config.mjs` da raiz. Como o ESLint resolve esses padrões a partir do config de cada projeto (`apps/mobile/eslint.config.mjs`), o padrão nunca casava, e a tela gerada do mobile, com 9 cores hex, passava no lint.
- **Por que o harness não pegou:** o próprio sensor tinha um ponto cego, e um sensor que nunca dispara parece "tudo ok".
- **Guide criado ou ajustado:** comentário no `eslint.config.mjs` explicando a resolução de caminhos.
- **Sensor criado ou ajustado:** a regra passou a valer para todos os arquivos (`**/*`), e `libs/design-tokens` a desliga no próprio config. Validado com um teste negativo (arquivo com violação proposital). **Regra:** todo sensor novo precisa de um teste negativo antes de ser marcado como ativo.

## 2026-12-10 — Lint, typecheck e testes verdes, mas o build do Next.js quebrado

- **O que aconteceu:** as libs importavam `./lib/x.js` (padrão do gerador para `nodenext`). TypeScript e Vitest aceitam, mas o Turbopack lê o `.ts` de origem e não encontra o `.js`.
- **Por que o harness não pegou:** nenhum sensor rodava o bundler.
- **Guide criado ou ajustado:** convenção "imports relativos com extensão `.ts`" em [convenções de código](../guias/convencoes-de-codigo.md); `allowImportingTsExtensions` no `tsconfig.base.json`.
- **Sensor criado ou ajustado:** o pre-commit passou a rodar `nx affected -t build` (sem o mobile, cujo `build` é o EAS na nuvem). Empacotamento do mobile (`nx export mobile`) ainda é manual.

## 2026-12-10 — Comandos do Nx e do pnpm travando sem terminal

- **O que aconteceu:** `pnpm nx add` ficou parado 10 minutos (o pnpm 12 pede aprovação interativa de scripts de build), e o hook de fim de turno travou com o daemon do Nx no Windows.
- **Por que o harness não pegou:** não havia timeout nem desligamento do daemon nos comandos não interativos.
- **Guide criado ou ajustado:** seção "Trabalhando com Nx" no AGENTS.md (`NX_DAEMON=false`, `--no-interactive`, `pnpm approve-builds`).
- **Sensor criado ou ajustado:** `scripts/harness/hook.mjs` roda tudo sem stdin, sem daemon, sem TUI e com timeout de 240 s.

## 2026-12-10 — Tokens inventados em vez dos do design system do time

- **O que aconteceu:** o agente criou `libs/design-tokens` com uma paleta inventada, quando o time já tinha um design system completo (artifact "Rotininha" no claude.ai).
- **Por que o harness não pegou:** nenhum guide dizia onde estava a fonte dos tokens, e nenhum sensor comparava o código com ela.
- **Guide criado ou ajustado:** [ADR-0011](../adr/0011-tokens-gerados-do-design-system-rotininha.md) e [convenções de código](../guias/convencoes-de-codigo.md). **Regra:** antes de inventar um valor de produto (cor, texto, regra), pergunte se já existe uma fonte.
- **Sensor criado ou ajustado:** `tokens.spec.ts` falha se `generated.ts` divergir do `tokens.json` ou se algum par de cor perder contraste.

## 2026-12-17 — ADR prescreveu uma estrutura que o framework não aceita

- **O que aconteceu:** os ADRs 0019 e 0023 puseram a camada `pages` do FSD em `apps/web/src/pages` com o roteador em `src/app`. O Next.js trata `src/pages` como Pages Router: cada slice viraria rota. Só apareceu ao planejar a primeira tela, lendo o código do Next instalado.
- **Por que o harness não pegou:** nenhum ADR exige conferir a decisão de pastas contra a versão instalada do framework, e ainda não havia tela para o build quebrar.
- **Guide criado ou ajustado:** [ADR-0025](../adr/0025-roteador-do-web-na-raiz-do-projeto.md) (roteador em `apps/web/app`, `apps/web/pages` vazia) e o README dessa pasta. **Regra:** decisão de estrutura de pastas de um framework é conferida na documentação ou no código da versão instalada antes de virar ADR.
- **Sensor criado ou ajustado:** `boundaries/no-unknown-files` e `boundaries/dependencies` no lint do web, com testes negativos; o build do Next.js no pre-commit e no CI falha se `pages/` e `app/` se separarem.

## 2026-12-17 — Sensor do FSD verde no teste, mas sem checar slices

- **O que aconteceu:** o teste negativo do `eslint-plugin-boundaries` (import entre duas slices de `widgets`) passava sem erro quando rodava dentro do Vitest, embora o `nx lint` e o hook pegassem a mesma violação. A causa é o `NODE_PATH` que o pnpm passa para o Vitest (com `node_modules/.pnpm/node_modules`): com ele, o plugin ignora a captura da slice (`{{ from.element.captured.slice }}`) e libera o import.
- **Por que o harness não pegou:** o sensor não estava quebrado; o teste dele é que rodava num ambiente diferente do lint de verdade. Sem o teste negativo, a regra das slices teria sido marcada como ativa sem prova.
- **Guide criado ou ajustado:** comentário em `apps/mobile/src/fsd-boundaries.spec.ts`. **Regra:** o teste negativo de um sensor roda a ferramenta como o harness roda (processo e ambiente próprios), não importada no processo de teste.
- **Sensor criado ou ajustado:** o teste executa o ESLint num processo Node à parte, com o ambiente limpo. Também: o `vitest-native` exige `@babel/core` 7; com o Babel 8 ele falha logo ao carregar o React Native.

## 2026-12-17 — CI pulava lint, typecheck e testes do mobile

- **O que aconteceu:** para não rodar o `build` do mobile (que é o EAS na nuvem), o CI usava `--exclude=mobile` no mesmo comando de `lint typecheck test build`, e assim tirava o app mobile de todos os sensores. Enquanto o mobile não tinha testes, ninguém notou.
- **Por que o harness não pegou:** a exclusão valia para o projeto inteiro, não só para o alvo `build`, e o resumo do CI também escondia o mobile da lista de afetados.
- **Guide criado ou ajustado:** comentário no `.github/workflows/ci.yml`.
- **Sensor criado ou ajustado:** o CI roda `lint typecheck test` em todos os afetados e só o `build` com `--exclude=mobile`, como o pre-commit (`scripts/harness/hook.mjs`).

## 2026-12-17 — Typecheck dependia de um pacote instalado por acaso

- **O que aconteceu:** ao remover o `jest-expo` (sem uso no mobile), o typecheck dos testes da `ui-web` quebrou: `HTMLElement` sem `querySelector`. Os tipos do DOM chegavam pelo `@types/jsdom`, que vinha junto com o `jest-expo`, e não pelo `tsconfig` da lib, que só declarava `es2022`.
- **Por que o harness não pegou:** o typecheck passava; ninguém conferia de onde vinham os tipos globais.
- **Guide criado ou ajustado:** `libs/ui-web/tsconfig.spec.json` declara `dom` e `dom.iterable` no `lib`. **Regra:** um projeto declara no próprio `tsconfig` as bibliotecas de tipos globais que usa.
- **Sensor criado ou ajustado:** nenhum novo; o typecheck do afetado no CI pegou a quebra ao juntar as branches.

## 2026-12-21 — Teste negativo da ui-web estourava o tempo no harness

- **O que aconteceu:** o `pnpm harness` falhou no `ui-web:test` e passou ao repetir. O teste negativo das fronteiras (`src/sensors/module-boundaries.spec.ts`) cria um ESLint completo; sozinho leva uns 4,7 s, e com os outros projetos rodando em paralelo passava do limite padrão de 5 s do Vitest.
- **Por que o harness não pegou:** o web e o mobile já davam 30 s aos testes por causa dos sensores, mas a ui-web ficou com o padrão, e rodando a lib sozinha o teste cabe no limite.
- **Guide criado ou ajustado:** comentário no `libs/ui-web/vitest.config.mts`. **Regra:** projeto com teste negativo que sobe ESLint ou Stylelint declara `testTimeout` como o web e o mobile.
- **Sensor criado ou ajustado:** `testTimeout: 30_000` na ui-web. Nenhuma regra ficou mais frouxa: só o tempo de espera.


## 2026-12-28 — Build do pre-commit falhava no Windows depois de um `next dev`

- **O que aconteceu:** depois de subir o `next dev` numa worktree para conferir as telas de Tarefas (#16), o `web:build` do pre-commit passou a falhar com `os error 1314` ("O cliente não tem o privilégio necessário"). O `next build` terminava bem, mas o Nx não conseguia gravar no cache a saída `apps/web/.next`, que agora tinha o link simbólico `.next/dev/node_modules/pg-…` criado pelo servidor de desenvolvimento. No Windows sem o Modo de Desenvolvedor, criar link simbólico exige privilégio. O commit ficou bloqueado e parecia erro de código.
- **Por que o harness não pegou:** o `build` usa a pasta `.next` inteira como saída cacheada, e o `next dev` escreve na mesma pasta. Nenhum guide avisava que os dois disputam o mesmo diretório.
- **Guide criado ou ajustado:** esta entrada. **Regra:** depois de rodar `next dev` (ou `pnpm web`) numa worktree, apague `apps/web/.next` antes de commitar. `git check-ignore apps/web/.next` confirma que a pasta é só artefato. Rodar `nx run web:build --skip-nx-cache` mostra se o erro é do cache e não do código.
- **Sensor criado ou ajustado:** nenhum. Fica como candidato: separar a saída do `next dev` (`distDir`) da saída do build, ou tirar `.next/dev` das saídas cacheadas do Nx.

## 2026-12-28 — Edição por script no Windows trocou as quebras de linha da spec

- **O que aconteceu:** um agente editou arquivos com um script Python no Windows, que grava `\r\n`. A spec 002 ficou com CRLF na cópia de trabalho, e o `check-acceptance` deixou de achar todos os critérios dela ("o teste cita CA-002-08, que não existe"), embora o Git normalize para LF no commit.
- **Por que o harness não pegou:** o sensor pegou, mas a mensagem aponta para o id do teste, não para a quebra de linha do arquivo.
- **Guide criado ou ajustado:** esta entrada. **Regra:** no Windows, edite com as ferramentas de edição do agente ou grave em modo binário/`newline='\n'`; se um sensor de docs disser que critérios existentes sumiram, confira as quebras de linha.
- **Sensor criado ou ajustado:** nenhum; proposta para o time: o `check-docs` avisar quando um `.md` tiver CRLF.

## 2026-12-28 — `mockRejectedValue` derrubava teste de componente do mobile já tratado

- **O que aconteceu:** no teste do "Eu escolho" (#18), o componente capturava a recusa da API e mostrava o aviso (a asserção passava), mas o Vitest ainda marcava o teste como falho com o próprio erro do mock. Com `mockRejectedValueOnce` o mesmo teste passa. A causa exata no `vitest-native` não ficou clara; o padrão se repetiu no teste de subir/descer.
- **Por que o harness não pegou:** o teste falha, então o sensor pega; o que confunde é a mensagem, que aponta para a linha do mock e não diz que a recusa foi tratada.
- **Guide criado ou ajustado:** esta entrada. **Regra:** nos testes de componente do mobile, simule recusa da API com `mockRejectedValueOnce` (um por chamada esperada).
- **Sensor criado ou ajustado:** nenhum.

## 2026-12-31 — Typecheck do mobile e do web verde sem checar nada

- **O que aconteceu:** um erro TS2883 no app mobile passou pelo harness e pelo CI no PR #52; só aparecia com `tsc --noEmit -p apps/mobile/tsconfig.app.json`. O alvo `mobile:typecheck` rodava apenas um `echo`: o plugin `@nx/js/typescript` desliga o `tsc --build` quando algum tsconfig referenciado tem `noEmit: true`, e o `apps/mobile/tsconfig.spec.json` tinha. Conferindo os outros projetos, o `apps/web` nem tinha alvo `typecheck` (o plugin pula projetos Next.js): os testes do web nunca eram checados e acumulavam 10 erros de tipo.
- **Por que o harness não pegou:** o `nx affected -t typecheck` conta um `echo` como sucesso e ignora projeto sem o alvo. Um sensor desligado parecia "tudo ok", como a regra de tokens em 2026-12-10.
- **Guide criado ou ajustado:** [ADR-0034](../adr/0034-typecheck-de-verdade-em-todo-projeto.md). **Regra:** tsconfig referenciado no `tsconfig.json` de um projeto não usa `noEmit` (o de testes grava em `out-tsc/vitest`); projeto que o `@nx/js` não cobre declara o `typecheck` à mão com um `tsc --noEmit -p` por tsconfig.
- **Sensor criado ou ajustado:** `noEmit` removido do tsconfig de testes do mobile; alvo `typecheck` explícito no `apps/web/package.json` (app e testes), com os erros corrigidos sem `any` nem `@ts-ignore`; novo `scripts/harness/check-typecheck-targets.mjs` no fim de turno, no pre-commit e no CI. Testes negativos: erro de tipo proposital no código e num teste do mobile e do web faz o `typecheck` falhar; o `noEmit` de volta ou o alvo do web removido faz o sensor falhar. No rebase sobre o PR #54, o alvo novo do web já pegou um TS2345 que tinha entrado na `main` em `preferences-form.spec.tsx` (mock tipado sem os parâmetros da action).

## 2026-12-31 — FOR UPDATE na criança dava deadlock com a chave estrangeira

- **O que aconteceu:** o `lockChild` da transação compartilhada (ADR-0035) travava a criança com `SELECT … FOR UPDATE`. Dois `once` simultâneos da mesma criança com chaves diferentes entravam em deadlock: o INSERT da chave de idempotência (FK para `children`) já põe `FOR KEY SHARE` na criança, e o `FOR UPDATE` de cada transação esperava o `KEY SHARE` da outra.
- **Por que o harness não pegou:** pegou. O cenário de integração com duas chaves diferentes acusou "deadlock detected" antes do commit. Os testes com uma chave só não teriam mostrado o problema.
- **Guide criado ou ajustado:** ADR-0035 e o comentário de `lockChild` em `apps/web/src/server/infrastructure/db/transaction.ts`. **Regra:** para serializar escritas por uma linha pai, use `FOR NO KEY UPDATE`, que convive com o `KEY SHARE` das chaves estrangeiras. Sempre trave por `lockChild`/`inTransaction`, nunca com SQL próprio.
- **Sensor criado ou ajustado:** cenário de regressão em `idempotency.integration.spec.ts` (dois Brindes simultâneos com chaves diferentes).

## 2026-12-31 — Gerador do Nx reformatou arquivos de configuração inteiros

- **O que aconteceu:** ao rodar `nx g @nx/playwright:configuration` para criar o `apps/web-e2e` (#29), o gerador passou o Prettier no `eslint.config.mjs` e no `nx.json` da raiz. A mudança útil eram duas linhas (o ignore de `test-output` e o plugin do Playwright), mas o diff mexia em quase todas as linhas das regras de fronteira, o que esconde a mudança real na revisão de um arquivo de sensor. O mesmo gerador também tocou o `.vscode/extensions.json`.
- **Por que o harness não pegou:** formatação não quebra nenhum sensor; só a leitura do diff mostra.
- **Guide criado ou ajustado:** esta entrada. **Regra:** depois de um `nx g`, leia o `git diff` dos arquivos da raiz (`eslint.config.mjs`, `nx.json`, `tsconfig.json`, `package.json`); se o gerador reformatou, restaure com `git checkout <arquivo>` e reaplique só a mudança necessária.
- **Sensor criado ou ajustado:** nenhum.
