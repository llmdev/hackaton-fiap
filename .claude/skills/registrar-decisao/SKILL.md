---
name: registrar-decisao
description: Registra uma decisão de arquitetura, stack, convenção ou processo do Rotininha como ADR em docs/adr. Use sempre que uma escolha afetar mais de um arquivo, for difícil de reverter, ou preencher algo listado em "Decisões em aberto" no docs/ARQUITETURA.md.
---

# Registrar decisão (ADR)

Siga o guia `docs/guias/como-registrar-decisao.md`. Resumo:

1. Leia `docs/adr/README.md` e descubra o próximo número livre (4 dígitos).
2. Confira se algum ADR existente já trata do assunto. Se sim, o novo ADR **substitui** o antigo; não edite o conteúdo do antigo, só o status (`Substituída por ADR-NNNN`).
3. Crie `docs/adr/NNNN-slug.md` a partir de `docs/adr/template.md`:
   - título exatamente `# ADR-NNNN: <título>`;
   - status **`Proposta`** (só um humano marca `Aceita`);
   - data de hoje no formato AAAA-MM-DD;
   - seções `## Contexto`, `## Decisão`, `## Alternativas consideradas`, `## Consequências`;
   - em Consequências, diga quais guides e sensors garantem a decisão.
4. Adicione a linha na tabela de `docs/adr/README.md`.
5. Se a decisão muda a arquitetura atual, atualize `docs/ARQUITETURA.md` (stack, fronteiras e "Decisões em aberto").
6. Se a decisão exige um sensor novo, adicione-o em `docs/harness/README.md` como 🕓 planejado.
7. Rode `node scripts/harness/check-docs.mjs` e corrija tudo o que ele apontar.
8. Mostre ao humano um resumo da decisão e pergunte se pode marcar como `Aceita`.
