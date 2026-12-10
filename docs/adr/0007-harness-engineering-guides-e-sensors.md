# ADR-0007: Harness engineering com guides e sensors

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha

## Contexto

Seguimos a técnica descrita em [Harness engineering for coding agent users](https://martinfowler.com/articles/harness-engineering.html) (Birgitta Böckeler, martinfowler.com, 2026). Nela, o *harness* externo é tudo o que o time coloca em volta do agente de código para aumentar a chance de acerto na primeira tentativa e para corrigir problemas antes de um humano revisar.

## Decisão

O harness do Rotininha é organizado em dois tipos de controle, descritos em [docs/harness](../harness/README.md):

- **Guides (feedforward):** orientam o agente antes de agir. Exemplos: `AGENTS.md`, `ARQUITETURA.md`, ADRs, guias de como fazer, especificações de feature e skills.
- **Sensors (feedback):** observam depois que o agente age e devolvem mensagens que ele consegue usar para se corrigir. Exemplos: typecheck, lint, fronteiras de módulo, testes, checagem de docs e revisão por IA.

Cada controle é classificado também como:

- **Computacional:** determinístico e rápido (scripts, linters, testes). Roda a cada mudança.
- **Inferencial:** feito por um modelo (revisão por IA). Mais caro, roda em momentos escolhidos.

Regras:

1. **Qualidade à esquerda:** cada checagem roda o mais cedo que seu custo permitir (no loop do agente, depois no pre-commit, depois na CI).
2. **Mensagens escritas para agentes:** todo sensor computacional explica *o que* falhou, *por que* é regra (apontando o ADR) e *como corrigir*.
3. **Loop de ajuste:** quando um erro do agente se repete, ele é registrado em [aprendizados](../harness/aprendizados.md) e vira um guide novo, um sensor novo ou os dois.
4. Todo ADR novo diz quais guides e sensors garantem a decisão.

## Alternativas consideradas

- **Apenas instruções (AGENTS.md):** regras que ninguém verifica são ignoradas com o tempo.
- **Apenas CI:** o feedback chega tarde e custa uma rodada de revisão humana.

## Consequências

- Hooks do Claude Code em `.claude/settings.json` rodam sensores dentro do loop do agente.
- O harness é mantido como código: muda junto com o projeto e é revisado em PR.
- O comportamento funcional continua dependendo de especificações claras escritas por humanos; testes gerados por IA não são considerados prova suficiente sozinhos.
