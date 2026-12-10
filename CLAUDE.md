@AGENTS.md

## Específico do Claude Code

- Skills do projeto em `.claude/skills/`: `/registrar-decisao`, `/nova-feature` e `/revisao-arquitetural`.
- Hooks em `.claude/settings.json` rodam sensores do harness: após cada edição (`PostToolUse`) e ao final de cada turno (`Stop`). Se um hook bloquear, corrija o problema apontado; não contorne o hook.
