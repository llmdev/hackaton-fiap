# Issue tracker: GitHub

As issues do Rotininha ficam no GitHub Issues do repositório `llmdev/hackaton-fiap`. Use o CLI `gh` em todas as operações.

A issue registra o **pedido** (bug, ideia, tarefa). A especificação com critérios de aceitação continua em [`docs/features/`](../features/README.md) e o trabalho entra na `main` por pull request ([ADR-0015](../adr/0015-feature-branches-e-pull-requests.md)). Quando uma issue virar feature, a spec referencia a issue (`#<n>`) e o PR a fecha (`Closes #<n>`).

## Convenções

- **Criar uma issue**: `gh issue create --title "..." --body "..."`. Para corpo com várias linhas, use heredoc.
- **Ler uma issue**: `gh issue view <número> --json number,title,body,labels,comments`.
- **Listar issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`, com os filtros `--label` e `--state` adequados.
- **Tornar uma issue sub-issue de outra**: `gh issue create --parent <pai> ...`, ou depois `gh issue edit <pai> --add-sub-issue <filha>` (`gh` 2.94+). Em `gh` mais antigo: `gh api --method POST repos/<owner>/<repo>/issues/<pai>/sub_issues -F sub_issue_id=<id-da-filha-no-banco>` (id de banco, como em **Bloqueio** abaixo). Sem sub-issues, coloque `Parte de #<pai>` no topo do corpo da filha.
- **Bloqueio**: use as **dependências nativas de issue** do GitHub, que são a representação canônica e aparecem na interface. Adicione com `gh issue create --blocked-by <n>,<n> ...` ou `gh issue edit <filha> --add-blocked-by <bloqueadora>` (`gh` 2.94+). Em `gh` mais antigo: `gh api --method POST repos/<owner>/<repo>/issues/<filha>/dependencies/blocked_by -F issue_id=<id-da-bloqueadora-no-banco>`, onde o id é o **id de banco** numérico (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`), _não_ o `#número` nem o `node_id`. Onde dependências não estiverem disponíveis, use uma linha `Bloqueada por: #<n>, #<n>` no topo do corpo da filha. Um ticket está desbloqueado quando todas as bloqueadoras estão fechadas.
- **Contar bloqueadoras abertas**: `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by` (só as abertas; 0 significa que pode começar). `gh issue view <n> --json blockedBy` também lista as fechadas, então filtre: `--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`.
- **Comentar**: `gh issue comment <número> --body "..."`
- **Aplicar / remover labels**: `gh issue edit <número> --add-label "..."` / `--remove-label "..."`
- **Fechar**: publique a explicação com `gh issue comment <número> --body "..."` e depois `gh issue close <número>`. Numa issue já fechada, `gh issue close --comment` descarta o comentário e ainda sai com código 0.

O `gh` deduz o repositório pelo `git remote -v` quando roda dentro do clone.

Abra issues só no repositório do projeto (`llmdev/hackaton-fiap`). Nunca abra issues em `mattpocock/skills` (o repositório de onde vêm estas skills). Antes do primeiro `gh issue create` de uma sessão, confira o destino com `gh repo view --json nameWithOwner`.

## Pull requests como fonte de pedidos

**PRs como fonte de pedidos: não.** _(Troque para `sim` se o repositório passar a tratar PRs externos como pedidos de feature; o `/triage` lê esta marcação.)_

Com `sim`, os PRs passam pelos mesmos labels e estados das issues, usando os equivalentes `gh pr`:

- **Ler um PR**: `gh pr view <número>`, depois `gh pr view <número> --comments` (fora de um TTY, `--comments` imprime só os comentários, não o corpo) e `gh pr diff <número>` para o diff.
- **Listar PRs externos para triagem**: `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Comentar / rotular / fechar**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

O GitHub usa a mesma numeração para issues e PRs, então um `#42` solto pode ser qualquer um dos dois: resolva com `gh pr view 42` e, se falhar, `gh issue view 42`.

## Quando uma skill disser "publicar no issue tracker"

Crie uma issue no GitHub.

## Quando uma skill disser "buscar o ticket relevante"

Leia como em **Ler uma issue** acima.

## Operações de wayfinding

Usadas pelo `/wayfinder`. O **mapa** é uma única issue, com issues **filhas** como tickets.

- **Mapa**: uma issue com o label `wayfinder:map`, contendo no corpo Notes / Decisions-so-far / Fog. `gh issue create --label wayfinder:map`.
- **Ticket filho**: uma issue ligada ao mapa como sub-issue do GitHub (ver **Tornar uma issue sub-issue de outra**). Sem sub-issues, adicione a filha a uma lista de tarefas no corpo do mapa e coloque `Parte de #<mapa>` no topo do corpo da filha. Labels: `wayfinder:<tipo>` (`research`/`prototype`/`grilling`/`task`). Ao ser assumido, o ticket é atribuído a quem está conduzindo.
- **Bloqueio**: ver **Bloqueio** em Convenções.
- **Consulta de fronteira**: liste as sub-issues abertas do mapa sem responsável e sem bloqueadora aberta, na ordem do mapa; a primeira vence. `gh api --paginate repos/{owner}/{repo}/issues/<mapa>/sub_issues --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'`. Sem sub-issues, leia as filhas da lista de tarefas do mapa e descarte as que tiverem responsável ou uma issue aberta na linha `Bloqueada por`.
- **Assumir**: `gh issue edit <n> --add-assignee @me`, a primeira escrita da sessão.
- **Resolver**: `gh issue comment <n> --body "<resposta>"`, depois `gh issue close <n>`, e então acrescente um ponteiro de contexto (resumo + link) sob o título `## Decisions so far` do mapa.
