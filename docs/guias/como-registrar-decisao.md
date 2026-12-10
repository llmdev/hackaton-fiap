# Como registrar uma decisão

Regra geral no [ADR-0001](../adr/0001-desenvolvimento-ai-first-e-registro-de-decisoes.md). No Claude Code, a skill `/registrar-decisao` executa estes passos.

## Quando registrar

Sempre que a escolha afetar mais de um arquivo ou for difícil de reverter: biblioteca nova, padrão de pastas, convenção, formato de API, ferramenta de teste, mudança de fronteira entre módulos, regra de processo.

Não precisa de ADR: nomes de variáveis, refatorações locais, correções de bug sem mudança de comportamento.

## Passos

1. Pegue o próximo número livre em [`docs/adr`](../adr/README.md) (4 dígitos).
2. Copie o [template](../adr/template.md) para `docs/adr/NNNN-slug-em-kebab-case.md`.
3. Preencha: título `# ADR-NNNN: …`, status, data, contexto, decisão, alternativas e consequências. Na seção de consequências, diga **quais guides e sensors garantem a decisão**.
4. Status: um agente cria sempre como `Proposta`. Só um humano muda para `Aceita`.
5. Adicione a linha na tabela do [índice](../adr/README.md).
6. Se a decisão muda a arquitetura atual, atualize [ARQUITETURA.md](../ARQUITETURA.md) (stack, fronteiras ou "decisões em aberto").
7. Se a decisão substitui outra, mude o status da antiga para `Substituída por ADR-NNNN`. Não apague nem reescreva o ADR antigo.
8. Rode `node scripts/harness/check-docs.mjs` e corrija o que ele apontar.
