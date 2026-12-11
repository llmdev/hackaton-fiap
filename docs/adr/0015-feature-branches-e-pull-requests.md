# ADR-0015: Feature branches com integração por pull request

- **Status:** Proposta
- **Data:** 2026-12-10
- **Decisores:** agente + revisão humana (pedido do time em 2026-12-10)

## Contexto

Até aqui os commits iam direto para `main`. Com mais de uma pessoa e vários agentes de código trabalhando no Rotininha ao mesmo tempo, isso deixa a `main` instável, mistura mudanças sem relação e não abre espaço para revisão humana antes da integração. O harness ([ADR-0007](0007-harness-engineering-guides-e-sensors.md)) prevê revisão humana e CI no PR, então precisa existir um PR.

## Decisão

Adotamos **feature branches de vida curta**, integradas à `main` **somente por pull request**.

1. **Nunca commitar direto na `main`.** Todo trabalho começa numa branch criada a partir da `main` atualizada.
2. **Nome da branch:** `<tipo>/<descricao-curta-em-kebab-case>`, em português, com os tipos:
   - `feature/` — funcionalidade nova ou alteração de comportamento (ex.: `feature/criar-rotina`);
   - `fix/` — correção de bug;
   - `docs/` — só documentação, ADRs ou specs;
   - `chore/` — harness, configuração, dependências, ferramentas;
   - `refactor/` — mudança de código sem mudança de comportamento.
3. **Uma branch, um assunto.** Uma feature corresponde a uma spec em `docs/features/`; mudanças sem relação vão em outra branch.
4. **Vida curta:** a branch deve ser integrada em poucos dias. Se a `main` andou, atualize a branch com `git rebase main` (ou merge da `main`) antes de pedir revisão.
5. **Pull request** usando o template em [`.github/pull_request_template.md`](../../.github/pull_request_template.md), com o checklist preenchido. O PR só é integrado com os sensores passando e aprovação de um humano.
6. **Integração por squash merge**; a mensagem final segue o idioma do projeto (português). A branch é apagada após o merge.
7. **Agentes** criam a branch antes do primeiro commit, nunca fazem `push --force` na `main` e não fazem merge do próprio PR.

## Alternativas consideradas

- **Commits direto na `main` (trunk-based puro):** simples, mas sem revisão humana nem CI antes da integração, e arriscado com vários agentes em paralelo.
- **Git Flow (`develop`, `release/*`, `hotfix/*`):** cerimônia demais para um hackathon com deploy ainda não definido.
- **Merge commit em vez de squash:** preserva commits intermediários, mas polui o histórico da `main` com passos de trabalho.

## Consequências

- A `main` fica sempre íntegra e cada mudança tem um PR com contexto, checklist e revisão.
- Abrir PR adiciona um passo a cada mudança, inclusive às pequenas.
- Guides: seção "Fluxo de branches e PRs" do [AGENTS.md](../../AGENTS.md), o [guia de feature](../guias/como-desenvolver-feature.md) e o template de PR.
- Sensors planejados (ver [harness](../harness/README.md)): bloqueio de commit na `main` no pre-commit, checagem do nome da branch, proteção da `main` no GitHub (PR obrigatório, aprovação e status checks) e CI no PR.
