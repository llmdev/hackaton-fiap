---
name: nova-feature
description: Conduz o desenvolvimento de uma feature do Rotininha do início ao fim — especificação com critérios de aceitação em docs/features, validação humana, implementação de dentro para fora (domain → contracts → API → UI) e verificação pelos sensores. Use quando o pedido for construir ou alterar uma funcionalidade do produto.
---

# Nova feature

Siga `docs/guias/como-desenvolver-feature.md`. Passos obrigatórios:

## 1. Contexto
Leia `AGENTS.md`, `docs/ARQUITETURA.md`, os ADRs relacionados e `docs/harness/aprendizados.md`.
Crie a feature branch a partir da `main` atualizada antes do primeiro commit: `git switch -c feature/<slug>` (ADR-0015).

## 2. Especificação (pare aqui até validar)
- Procure a spec em `docs/features/`. Se não existir, crie `NNN-slug.md` a partir de `docs/features/template.md`, status `Rascunho`, e adicione-a na tabela de `docs/features/README.md`.
- Critérios de aceitação no formato "Dado / quando / então", testáveis, cada um com id `CA-NNN-XX` (ADR-0023).
- Liste perguntas em aberto.
- **Mostre a spec ao humano e espere a validação.** Não escreva código de produção com a spec em `Rascunho`.

## 3. Plano
- Preencha "Impacto técnico" na spec.
- Confira cada import planejado com a tabela de fronteiras em `docs/ARQUITETURA.md`.
- Se precisar de algo em "Decisões em aberto", pare e use `/registrar-decisao` ou pergunte.

## 4. Implementação, de dentro para fora
Camadas de Clean Architecture (ADR-0012); dependências sempre apontam para dentro.
1. `libs/core/src/domain`: entidades e regras + testes (um ou mais por critério de aceitação, com o id `CA-NNN-XX` no nome do teste).
2. `libs/core/src/application`: caso de uso e portas + testes com portas em memória.
3. `libs/contracts`: schemas Zod.
4. Adaptadores: portas em `apps/web/src/server/infrastructure`, montagem em `apps/web/src/server`, Route Handler em `apps/web/src/app/api`.
5. `libs/api-client`.
6. UI web e mobile: invoque a skill `frontend-design` antes de codar (ADR-0013), com o design system como briefing fixo; implemente só com tokens de `libs/design-tokens` e critique o resultado.

Rode os sensores ao fim de cada etapa, não só no final.

## 5. Verificação e registro
- Rode todos os sensores do `AGENTS.md` (seção 6) e corrija as falhas.
- Para mudanças grandes, rode `/revisao-arquitetural`.
- Marque `[x]` só nos critérios que já têm teste citando o id e atualize o status da spec. O `check-acceptance` confere.
- Decisões novas → ADR. Erros que um sensor poderia ter pego → `docs/harness/aprendizados.md`.
- Abra o PR para a `main` com `.github/pull_request_template.md` preenchido. Não faça merge do próprio PR (ADR-0015).
