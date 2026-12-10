# ADR-0001: Desenvolvimento AI-first com decisões registradas em ADRs

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha

## Contexto

O Rotininha será construído principalmente por agentes de código (Claude Code e similares), com humanos direcionando e revisando. Agentes não têm memória entre sessões: o que não está escrito no repositório não existe para eles. Sem um registro explícito, cada sessão pode tomar decisões diferentes para o mesmo problema.

## Decisão

1. Todo o conhecimento necessário para trabalhar no projeto fica **dentro do repositório**, em `docs/`.
2. Toda decisão de arquitetura, stack, convenção ou processo vira um **ADR** em `docs/adr/`, numerado em sequência (`NNNN-slug.md`), seguindo [o template](template.md), e é listada no [índice](README.md).
3. ADRs não são editados depois de aceitos, exceto para mudar o status. Uma decisão revista gera um ADR novo que **substitui** o anterior (`Status: Substituída por ADR-XXXX`).
4. [`docs/ARQUITETURA.md`](../ARQUITETURA.md) é a visão consolidada e atual da arquitetura; ela aponta para os ADRs que a justificam.
5. [`AGENTS.md`](../../AGENTS.md), na raiz, é o ponto de entrada para qualquer agente: mapa do repositório, regras e fluxo de trabalho. Ele é curto e aponta para `docs/`.
6. Quando um agente encontra uma decisão não registrada, ele **para e pergunta** (ou propõe um ADR com status `Proposta`), em vez de decidir em silêncio.

## Alternativas consideradas

- **Decisões só em conversas ou PRs:** se perdem entre sessões e não chegam ao contexto do agente.
- **Um único documento grande de arquitetura:** fica desatualizado e perde o "porquê" de cada escolha.

## Consequências

- Mais escrita no início, menos retrabalho e menos divergência depois.
- O sensor `scripts/harness/check-docs.mjs` valida formato, numeração, índice e links dos ADRs.
- A skill `/registrar-decisao` guia a criação de novos ADRs.
