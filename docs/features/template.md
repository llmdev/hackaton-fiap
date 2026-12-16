# Feature NNN: Nome da feature

- **Status:** Rascunho <!-- Rascunho | Validada | Em andamento | Concluída -->
- **Plataformas:** web, mobile
- **ADRs relacionados:** —

## Problema

Quem tem o problema e qual é. Uma ou duas frases.

## Comportamento esperado

Descrição do que o usuário consegue fazer quando a feature estiver pronta.

## Critérios de aceitação

Escritos de forma testável. Cada critério tem um id `CA-NNN-XX` (NNN é o número desta spec) e vira pelo menos um teste que cita esse id no nome. Marque `[x]` quando o teste existir: o sensor `check-acceptance` confere ([ADR-0023](../adr/0023-ferramentas-da-apresentacao-e-sensores-para-codar.md)).

- [ ] **CA-NNN-01** **Dado** …, **quando** …, **então** ….
- [ ] **CA-NNN-02** **Dado** …, **quando** …, **então** ….

## Fora do escopo

O que esta feature deliberadamente **não** faz.

## Impacto técnico

| Camada | Mudança |
|---|---|
| `libs/core/src/domain` (entidades, regras) | |
| `libs/core/src/application` (casos de uso, portas) | |
| `libs/contracts` | |
| Adaptadores (`apps/web/src/server`) | |
| API (`apps/web/src/app/api`) | |
| UI web (`libs/ui-web` + telas em `apps/web`) | |
| UI mobile (`libs/ui-mobile` + telas em `apps/mobile`) | |

## Perguntas em aberto

- …
