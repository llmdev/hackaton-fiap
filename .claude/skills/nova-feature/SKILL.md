---
name: nova-feature
description: Conduz o desenvolvimento de uma feature do Rotininha do início ao fim — especificação com critérios de aceitação em docs/features, validação humana, implementação de dentro para fora (domain → contracts → API → UI) e verificação pelos sensores. Use quando o pedido for construir ou alterar uma funcionalidade do produto.
---

# Nova feature

Siga `docs/guias/como-desenvolver-feature.md`. Passos obrigatórios:

## 1. Contexto
Leia `AGENTS.md`, `docs/ARQUITETURA.md`, os ADRs relacionados e `docs/harness/aprendizados.md`.

## 2. Especificação (pare aqui até validar)
- Procure a spec em `docs/features/`. Se não existir, crie `NNN-slug.md` a partir de `docs/features/template.md`, status `Rascunho`, e adicione-a na tabela de `docs/features/README.md`.
- Critérios de aceitação no formato "Dado / quando / então", testáveis.
- Liste perguntas em aberto.
- **Mostre a spec ao humano e espere a validação.** Não escreva código de produção com a spec em `Rascunho`.

## 3. Plano
- Preencha "Impacto técnico" na spec.
- Confira cada import planejado com a tabela de fronteiras em `docs/ARQUITETURA.md`.
- Se precisar de algo em "Decisões em aberto", pare e use `/registrar-decisao` ou pergunte.

## 4. Implementação, de dentro para fora
1. `libs/core/domain` + testes (um ou mais por critério de aceitação).
2. `libs/core/contracts` (schemas Zod).
3. Serviço em `apps/web/src/server` e Route Handler em `apps/web/src/app/api`.
4. `libs/core/api-client`.
5. UI web e mobile, só com tokens de `libs/design-tokens`.

Rode os sensores ao fim de cada etapa, não só no final.

## 5. Verificação e registro
- Rode todos os sensores do `AGENTS.md` (seção 5) e corrija as falhas.
- Para mudanças grandes, rode `/revisao-arquitetural`.
- Marque os critérios atendidos e atualize o status da spec.
- Decisões novas → ADR. Erros que um sensor poderia ter pego → `docs/harness/aprendizados.md`.
