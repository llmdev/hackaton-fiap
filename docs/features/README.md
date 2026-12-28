# Especificações de features

Cada feature começa com uma especificação escrita **antes** do código. Ela é o principal guide do *behaviour harness*: o agente sabe o que construir, e os testes de aceitação nascem dos critérios descritos aqui.

- Arquivo: `NNN-slug.md` (ex.: `001-criar-rotina.md`), a partir do [template](template.md).
- Status: `Rascunho` → `Validada` (humano aprovou) → `Em andamento` → `Concluída`.
- Um agente só implementa uma spec com status `Validada` ou posterior.
- Cada critério de aceitação tem um id `CA-NNN-XX`. O teste que o cobre cita o id no nome (ex.: `it('CA-001-06: …')`), e o critério só é marcado `[x]` quando esse teste existe. O sensor `scripts/harness/check-acceptance.mjs` confere isso ([ADR-0023](../adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md)).

| Nº | Feature | Status |
|---|---|---|
| [001](001-regras-de-tarefas-e-gamificacao.md) | Regras de tarefas e gamificação (motor no `core`) | Em andamento |
| [002](002-familia-acesso-e-alertas.md) | Família, acesso e alertas | Em andamento |
| [003](003-agenda-escolar-compromissos.md) | Agenda escolar: Compromissos (provas, entregas e eventos) | Validada |
| [004](004-chat-da-familia-e-pedido-de-ajuda.md) | Chat da família e "Preciso de ajuda" | Validada |
