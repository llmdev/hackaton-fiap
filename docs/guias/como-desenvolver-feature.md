# Como desenvolver uma feature

No Claude Code, a skill `/nova-feature` executa estes passos.

## 0. Branch

Antes do primeiro commit, crie a branch a partir da `main` atualizada ([ADR-0015](../adr/0015-feature-branches-e-pull-requests.md)):

```sh
git switch main && git pull
git switch -c feature/<descricao-curta>
```

## 1. Especificação

1. Procure a spec em [`docs/features`](../features/README.md). Se não existir, crie a partir do [template](../features/template.md) com status `Rascunho`.
2. Os critérios de aceitação precisam ser testáveis ("dado, quando, então") e ter um id `CA-NNN-XX` ([ADR-0023](../adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md)).
3. Mostre a spec ao humano e espere a validação (`Validada`) antes de escrever código. Dúvidas vão para "Perguntas em aberto".

## 2. Plano

1. Preencha a tabela "Impacto técnico" da spec.
2. Confira cada mudança com as [fronteiras de módulo](../ARQUITETURA.md#fronteiras-entre-módulos).
3. Se o plano exige algo em "Decisões em aberto", pare e pergunte.

## 3. Implementação (de dentro para fora)

Siga as camadas do [ADR-0012](../adr/0012-clean-architecture-com-nucleo-em-libs-core.md): as dependências apontam para dentro.

1. **Domínio:** entidades, objetos de valor e regras em `libs/core/src/domain`, com testes unitários cobrindo cada critério de aceitação; o nome do teste cita o id do critério (ex.: `it('CA-001-06: …')`). Regra violada → `DomainError` com `code` estável.
2. **Aplicação:** caso de uso em `libs/core/src/application/<contexto>/`, recebendo as portas (interfaces) que precisa por injeção. Teste com implementações em memória das portas.
3. **Contratos:** schemas Zod de entrada e saída em `libs/contracts`.
4. **Adaptadores:** implementação das portas em `apps/web/src/server/infrastructure`; montagem do caso de uso em `apps/web/src/server`; Route Handler em `apps/web/src/app/api` que valida com o schema, chama o caso de uso e converte o resultado ou o `DomainError` em resposta.
5. **Cliente:** função em `libs/api-client`.
6. **UI web e mobile:** primeiro use a skill `frontend-design` ([ADR-0013](../adr/0013-interfaces-com-a-skill-frontend-design.md)) para o plano de design (tokens do DS escolhidos, layout, hierarquia, textos e estados vazios/erro); depois implemente os componentes reutilizáveis em `libs/ui-web` e `libs/ui-mobile` ([ADR-0014](../adr/0014-bibliotecas-de-componentes-ui-web-e-ui-mobile.md)), só com tokens de `libs/design-tokens`, componha as telas nos apps e critique o resultado.

Exemplo de formato (ilustrativo, não é uma feature validada):

```ts
// libs/core/src/domain/task/task.ts
export class Task {
  private constructor(readonly id: string, readonly title: string) {}
  static create(id: string, title: string): Task {
    if (!title.trim()) throw new DomainError('task.title-required', 'A tarefa precisa de um título.');
    return new Task(id, title.trim());
  }
}

// libs/core/src/application/task/ports.ts
export interface TaskRepository { save(task: Task): Promise<void> }
export interface IdGenerator { next(): string }

// libs/core/src/application/task/create-task.ts
export function createTask(deps: { tasks: TaskRepository; ids: IdGenerator }) {
  return async (input: { title: string }) => {
    const task = Task.create(deps.ids.next(), input.title);
    await deps.tasks.save(task);
    return task;
  };
}
```

## 4. Verificação

1. Rode os sensores listados no [AGENTS.md](../../AGENTS.md#6-sensores-rode-antes-de-terminar).
2. Para mudanças grandes, rode a skill `/revisao-arquitetural`.
3. Marque `[x]` nos critérios que têm teste e mude o status. O sensor `check-acceptance` recusa `[x]` sem teste e spec `Concluída` com critério aberto.

## 5. Pull request

1. Atualize a branch com a `main` (`git rebase main`) e rode `pnpm harness` de novo.
2. Abra o PR para a `main` preenchendo o [template](../../.github/pull_request_template.md).
3. O merge (squash) só acontece com os sensores passando e aprovação de um humano. Agentes não fazem merge do próprio PR.

## 6. Registro

- Decisão nova → ADR.
- Erro que se repetiu ou que um sensor poderia ter pego → [aprendizados](../harness/aprendizados.md).
