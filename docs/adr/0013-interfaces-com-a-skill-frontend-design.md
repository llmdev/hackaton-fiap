# ADR-0013: Interfaces desenvolvidas com a skill frontend-design

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time (definiu a regra em 2026-12-10)

## Contexto

Agentes de código tendem a produzir telas genéricas, com cara de "gerado por IA". O Rotininha tem público e tom muito específicos: crianças de 6 a 18 anos, responsáveis e a filosofia Montessori de nunca punir. Por isso a interface precisa de intenção de design: hierarquia, composição, texto e estados vazios ou de erro pensados.

A skill **frontend-design** (plugin oficial `frontend-design@claude-plugins-official`) conduz esse trabalho em duas passadas:

1. planejar e revisar o plano contra o briefing;
2. construir e criticar o resultado.

## Decisão

**Toda vez que um agente desenvolver ou alterar uma interface** (tela, página, componente visual, web ou mobile), ele usa a skill `frontend-design` antes de escrever o código.

- **Claude Code:** invoque a skill `frontend-design`. O plugin está habilitado no projeto em `.claude/settings.json` (`enabledPlugins`).
- **Outros agentes** (Codex, Cursor etc.): leiam e sigam `.agents/skills/frontend-design/SKILL.md`. A skill está versionada no repositório pelo CLI `skills`, com origem e hash em `skills-lock.json`.

### Como a skill se encaixa no design system

O design system Rotininha ([ADR-0005](0005-design-system-somente-tokens-compartilhados.md), [ADR-0011](0011-tokens-gerados-do-design-system-rotininha.md)) é o **briefing fixo** da skill.

- **Cor, tipografia, espaço, raio, sombra e tamanhos** vêm **só** dos tokens. O passo de "criar um sistema de tokens" da skill vira **escolher quais tokens do DS usar** e com qual hierarquia. Nunca se inventam cores hex nem fontes novas.
- **Voz e escrita** seguem o guia do DS (seção "Voz e escrita"): frases curtas, verbo primeiro e nenhuma punição. Quando o guia da skill e o do DS divergirem, vale o do DS.
- **Acessibilidade** segue o DS:
  - áreas de toque `target-min` e `target-kid`;
  - foco visível com `--focus`;
  - `data-font-size`, `data-font="leitura"` e movimento reduzido.
- A skill decide o que o DS não decide: composição e layout da tela, hierarquia, o único elemento de destaque, densidade, movimento pontual, textos e estados vazios ou de erro.
- Os componentes de referência do DS (artifact "Rotininha", aba Componentes) servem de base visual e de comportamento antes de criar um componente novo.

## Alternativas consideradas

- **Sem processo de design:** telas genéricas e inconsistentes entre web e mobile.
- **Skill `interface-design`:** também existe neste ambiente, mas o time escolheu a `frontend-design`.
- **Só o plugin:** atenderia apenas o Claude Code. Por isso a skill também foi instalada em `.agents/skills`, a pasta padrão dos outros agentes, travada por `skills-lock.json`.

## Consequências

- O plano de design (tokens escolhidos, layout em ASCII, princípios) aparece antes do código e pode ser revisado pelo humano.
- Telas novas levam um pouco mais de tempo para começar.
- Não há sensor computacional que prove que a skill foi usada. O controle é inferencial: a skill `/revisao-arquitetural` verifica se mudanças de UI seguem este ADR, e o lint continua barrando cores literais.
- Quem usa o Claude Code precisa ter acesso ao marketplace `claude-plugins-official` para o plugin carregar.
- Existem duas cópias da mesma skill: o plugin e `.agents/skills`. Ao atualizar uma, atualize a outra pelo CLI `skills` para que não divirjam.
