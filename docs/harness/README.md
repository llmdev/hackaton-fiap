# Harness do Rotininha

Baseado em [Harness engineering for coding agent users](https://martinfowler.com/articles/harness-engineering.html) e formalizado no [ADR-0007](../adr/0007-harness-engineering-guides-e-sensors.md).

O harness é tudo o que colocamos em volta do agente de código, além do modelo, para:

1. aumentar a chance de ele acertar na primeira tentativa (**guides**, feedforward);
2. detectar e corrigir problemas antes que um humano precise revisar (**sensors**, feedback).

Cada controle também é **computacional** (determinístico, rápido, barato) ou **inferencial** (feito por um modelo, mais caro e não determinístico).

## Mapa de controles

Status: ✅ ativo · 🕓 planejado (entra quando o workspace Nx for criado) · 💤 futuro

### Guides (feedforward)

| Guide | Tipo | Onde | Status |
|---|---|---|---|
| Ponto de entrada e regras | inferencial | [AGENTS.md](../../AGENTS.md), [CLAUDE.md](../../CLAUDE.md) | ✅ |
| Arquitetura atual e decisões em aberto | inferencial | [ARQUITETURA.md](../ARQUITETURA.md) | ✅ |
| Decisões com contexto | inferencial | [ADRs](../adr/README.md) | ✅ |
| Especificação de feature (behaviour harness) | inferencial | [features](../features/README.md) | ✅ |
| Como fazer | inferencial | [guias](../guias/) | ✅ |
| Fluxo de feature branches e template de PR (ADR-0015) | inferencial | AGENTS.md, `.github/pull_request_template.md` | ✅ |
| Erros que não devem se repetir | inferencial | [aprendizados.md](aprendizados.md) | ✅ |
| Skill `/registrar-decisao` | inferencial | `.claude/skills/registrar-decisao` | ✅ |
| Skill `/nova-feature` | inferencial | `.claude/skills/nova-feature` | ✅ |
| Skill `frontend-design` para toda interface (ADR-0013) | inferencial | plugin em `.claude/settings.json` | ✅ |
| Geradores Nx (`nx g`) para apps e libs, com o comando padrão no AGENTS.md | computacional | plugins Nx | ✅ |
| Geradores próprios (feature, Route Handler, componente) | computacional | `tools/` | 🕓 |
| Tipos TypeScript (strict + `noUncheckedIndexedAccess`) | computacional | `tsconfig.base.json` | ✅ |
| Exemplo de ponta a ponta: contrato → Route Handler → cliente | inferencial | `health` em contracts, web e api-client | ✅ |

### Sensors (feedback)

| Sensor | Tipo | Quando roda | Status |
|---|---|---|---|
| Checagem de docs e ADRs | computacional | hook pós-edição em `docs/`, fim de turno, pre-commit | ✅ |
| ESLint no arquivo editado | computacional | hook pós-edição | ✅ |
| Fronteiras de módulo e imports proibidos em libs compartilhadas | computacional | lint (todos os momentos) | ✅ |
| Camadas do core: `domain` não importa `application`; core sem imports externos | computacional | lint de `libs/core` | ✅ |
| Libs de UI (`type:ui`) só importam tokens e não importam `next`/`expo-router` (ADR-0014) | computacional | lint | ✅ na `ui-web`, com teste negativo em `libs/ui-web/src/sensors/module-boundaries.spec.ts`; ✅ na `ui-mobile` (teste negativo manual em 2026-12-17: import de `expo-router` e do app barrados) |
| Cores literais em TS/TSX fora de `design-tokens` | computacional | lint | ✅ |
| Cores literais em arquivos `.css` (Stylelint: hex, nome e funções de cor; `stylelint.config.mjs`) | computacional | hook pós-edição em `.css`, target `lint-styles` (fim de turno, pre-commit, CI) | ✅ teste negativo em `apps/web/sensors/stylelint.spec.ts` |
| Tokens gerados em dia com o `tokens.json` do design system | computacional | testes de `design-tokens` | ✅ |
| Contraste WCAG dos pares de cor nos 8 temas | computacional | testes de `design-tokens` | ✅ |
| `any` explícito e `@ts-ignore` | computacional | lint | ✅ |
| Typecheck | computacional | fim de turno, pre-commit, CI | ✅ |
| Typecheck de verdade em todo projeto: alvo presente, rodando `tsc` e cobrindo todos os tsconfig (`check-typecheck-targets`, ADR-0034) | computacional | fim de turno, pre-commit, CI | ✅ teste negativo manual em 2026-12-31: com o `noEmit` de volta no `tsconfig.spec.json` do mobile, ou sem o alvo do web, o sensor falha |
| Testes unitários (Vitest nas libs) | computacional | fim de turno, pre-commit, CI | ✅ |
| Cobertura mínima do `libs/core` (90% linhas, funções e statements; 85% branches) (ADR-0023) | computacional | testes do core | ✅ |
| Critério de aceitação ligado a teste: `check-acceptance` (ADR-0023) | computacional | edição de spec, fim de turno, pre-commit, CI | ✅ |
| Camadas do FSD nos apps com `eslint-plugin-boundaries` (ADR-0019, ADR-0023, ADR-0025): camada só importa as de baixo, slice não importa irmã, arquivo fora das camadas falha | computacional | lint | ✅ no web (`apps/web/eslint.config.mjs`, testes negativos em `apps/web/sensors/fsd-boundaries.spec.ts`) e no mobile (`apps/mobile/eslint.config.mjs`, teste negativo em `apps/mobile/src/fsd-boundaries.spec.ts`) |
| Testes de componente com Testing Library + Vitest (ADR-0023) | computacional | fim de turno, pre-commit, CI | ✅ no web e na `ui-web` (jsdom); ✅ no mobile e na `ui-mobile` (`@testing-library/react-native` sobre o React Native real, com o plugin `vitest-native`) |
| Testes de integração contra Postgres em Docker: isolamento por família (ADR-0016, ADR-0023) | computacional | CI (serviço `postgres`), local sob demanda (`pnpm test:integration`) | ✅ `apps/web/src/server/**/*.integration.spec.ts`; teste negativo manual em 2026-12-21: sem o filtro por `family_id` no histórico e nas Crianças, 4 testes falham |
| Migrações em dia com o schema do Drizzle (`drizzle-kit generate` sem diferença) | computacional | CI | ✅ teste negativo manual em 2026-12-21: uma coluna nova sem migração faz o passo falhar |
| Referências de projeto TS em dia (`nx sync`) | computacional | fim de turno, pre-commit | ✅ |
| Teste de contrato: todo Route Handler valida com `contracts` | computacional | lint ou teste estrutural | 🕓 |
| Skill `/revisao-arquitetural` | inferencial | sob demanda, antes de PRs grandes | ✅ |
| Pre-commit (docs + lint, typecheck, testes e build do afetado) | computacional | `git commit` | ✅ |
| Empacotamento do mobile (`nx export mobile`) | computacional | manual | 🕓 |
| CI no GitHub Actions (`.github/workflows/ci.yml`): os sensores do pre-commit num ambiente limpo, uma vez por mudança (ADR-0020, ADR-0026) | computacional | PR para a `main` e push na `main` | ✅ |
| Revisão por IA no PR | inferencial | PR | 💤 |
| Bloqueio de commit direto na `main` e nome de branch `<tipo>/<descricao>` (ADR-0015) | computacional | pre-commit; nome da branch também no CI | ✅ |
| Proteção da `main` no GitHub: PR obrigatório, aprovação humana e o job `sensores` do CI obrigatório (ADR-0015) | computacional | push / PR | 💤 desligada por decisão do time em 2026-12-16: o repositório é privado no plano gratuito do GitHub, que não aplica proteção de branch. A barreira é o pre-commit e o CI vermelho no PR |
| E2E do web com Playwright (ADR-0020, ADR-0036): projeto `apps/web-e2e` contra o `next start` (porta 3100) e o banco `rotininha_test_e2e`, com migrações e seed no `globalSetup`; só Chromium | computacional | CI (job `e2e`, em paralelo aos sensores, quando o `web-e2e` é afetado); local sob demanda (`pnpm e2e`) | ✅ fumaça "o Responsável entra, cria uma Tarefa e a vê na lista"; o fluxo central completo (conclusão pela API, confirmação e saldo) entra com a #20. Teste negativo manual em 2026-12-31: exigir a Tarefa no período errado faz o teste falhar |
| E2E do mobile | computacional | — | 💤 fora do MVP (ADR-0020) |
| Mutation testing do `domain` | computacional | CI pós-integração | 💤 |
| Código morto e dependências desatualizadas | computacional | contínuo (agendado) | 💤 |

## Onde cada sensor roda ("qualidade à esquerda")

| Momento | O que roda | Custo |
|---|---|---|
| **Após cada edição** (hook `PostToolUse`) | docs/ADRs se for `.md`; ESLint se for código; Stylelint se for `.css` | segundos |
| **Fim de cada turno do agente** (hook `Stop`) | docs; critérios de aceitação; `nx sync`; `nx affected -t lint lint-styles typecheck test` desde o último commit | ~20 s |
| **Pre-commit** (`.githooks/pre-commit`) | nome da branch (nunca `main`) + o mesmo do fim de turno + `nx affected -t build` (sem o mobile) | ~1 min |
| **CI** (PR para a `main` e push na `main`) | nome da branch, docs, critérios, `nx sync:check`, `nx affected -t lint lint-styles typecheck test build`, migrações em dia e testes de integração com Postgres; em paralelo, o job `e2e` (Playwright, só se o `web-e2e` for afetado); depois: revisão por IA | minutos |
| **Pós-integração / agendado** | mutation testing, drift | minutos a horas |

Implementação: [`.claude/settings.json`](../../.claude/settings.json) e [`.githooks/pre-commit`](../../.githooks/pre-commit) chamam [`scripts/harness/hook.mjs`](../../scripts/harness/hook.mjs), nos modos `post-edit`, `stop` e `pre-commit`. As regras de lint ficam em [`eslint.config.mjs`](../../eslint.config.mjs) (as do FSD do web em `apps/web/eslint.config.mjs`) e as de CSS em [`stylelint.config.mjs`](../../stylelint.config.mjs). Os testes negativos dos sensores ficam junto dos testes do projeto (`sensors/`), então rodam em todo `nx test`. O pre-commit é ativado pelo script `prepare` do `package.json` (`git config core.hooksPath .githooks`).

## Como escrever um sensor

Toda mensagem de erro de sensor deve ser útil para um agente, no formato:

```
✗ [id-da-regra] arquivo:linha
  O QUE: o que está errado.
  POR QUÊ: a regra e o ADR que a justifica.
  COMO CORRIGIR: o passo concreto.
```

Isso vale também para regras de lint customizadas: a mensagem deve dizer qual token, lib ou padrão usar.

## Loop de ajuste (steering loop)

O harness não é configurado uma vez só; ele evolui com os erros:

1. Um agente comete um erro que um humano percebe na revisão, ou que se repete.
2. Registre em [aprendizados.md](aprendizados.md): o que aconteceu e qual controle teria evitado.
3. Crie ou melhore um **guide** (doc, skill, exemplo) para prevenir, e um **sensor** para detectar.
4. Prefira sensores computacionais; use inferenciais quando o problema for semântico.
5. Atualize este mapa.

## Riscos conhecidos

- **Comportamento:** testes gerados por IA não provam que a feature faz o que o usuário precisa. Os critérios de aceitação das specs são escritos e validados por humanos.
- **Sensor que nunca dispara** pode indicar qualidade ou um ponto cego. Revise periodicamente se os sensores ainda pegam algo.
- **Coerência:** guides e sensors não podem se contradizer. Ao mudar um, verifique o outro.
