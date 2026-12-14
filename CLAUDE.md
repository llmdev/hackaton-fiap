@AGENTS.md

## Específico do Claude Code

- Skills do projeto em `.claude/skills/`: `/registrar-decisao`, `/nova-feature` e `/revisao-arquitetural`.
- Ao desenvolver ou alterar qualquer interface, invoque a skill `frontend-design` antes de codar (plugin habilitado em `.claude/settings.json`; regras em [ADR-0013](docs/adr/0013-interfaces-com-a-skill-frontend-design.md)).
- Hooks em `.claude/settings.json` rodam sensores do harness: após cada edição (`PostToolUse`) e ao final de cada turno (`Stop`). Se um hook bloquear, corrija o problema apontado; não contorne o hook.

## Agent skills

### Issue tracker

As issues ficam no GitHub Issues de `llmdev/hackaton-fiap`, acessadas pelo CLI `gh`. Ver `docs/agents/issue-tracker.md`.

### Triage labels

Usa os cinco labels padrão: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` e `wontfix`. Ver `docs/agents/triage-labels.md`.

### Domain docs

Contexto único: `GLOSSARY.md` na raiz e ADRs em `docs/adr/`. Ver `docs/agents/domain.md`.
