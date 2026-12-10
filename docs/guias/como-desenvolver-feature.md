# Como desenvolver uma feature

No Claude Code, a skill `/nova-feature` executa estes passos.

## 1. Especificação

1. Procure a spec em [`docs/features`](../features/README.md). Se não existir, crie a partir do [template](../features/template.md) com status `Rascunho`.
2. Os critérios de aceitação precisam ser testáveis ("dado, quando, então").
3. Mostre a spec ao humano e espere a validação (`Validada`) antes de escrever código. Dúvidas vão para "Perguntas em aberto".

## 2. Plano

1. Preencha a tabela "Impacto técnico" da spec.
2. Confira cada mudança com as [fronteiras de módulo](../ARQUITETURA.md#fronteiras-entre-módulos).
3. Se o plano exige algo em "Decisões em aberto", pare e pergunte.

## 3. Implementação (de dentro para fora)

1. **Domínio:** entidades e regras em `libs/core/domain`, com testes unitários cobrindo cada critério de aceitação.
2. **Contratos:** schemas Zod em `libs/core/contracts`.
3. **Serviço e API:** serviço em `apps/web/src/server`; Route Handler em `apps/web/src/app/api` validando com o schema.
4. **Cliente:** função em `libs/core/api-client`.
5. **UI web e mobile:** componentes usando apenas tokens de `libs/design-tokens`.

## 4. Verificação

1. Rode os sensores listados no [AGENTS.md](../../AGENTS.md#5-sensores-rode-antes-de-terminar).
2. Para mudanças grandes, rode a skill `/revisao-arquitetural`.
3. Marque os critérios de aceitação atendidos na spec e mude o status.

## 5. Registro

- Decisão nova → ADR.
- Erro que se repetiu ou que um sensor poderia ter pego → [aprendizados](../harness/aprendizados.md).
