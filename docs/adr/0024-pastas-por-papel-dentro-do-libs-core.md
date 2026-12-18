# ADR-0024: Pastas por papel dentro do libs/core

- **Status:** Aceita
- **Data:** 2026-12-17
- **Decisores:** Lucas (pediu a divisão por papel na revisão da #10), redigido por agente

## Contexto

O [ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md) fixou as camadas `domain` e `application` no `libs/core`, e as [convenções](../guias/convencoes-de-codigo.md) pediam só uma pasta por contexto de negócio dentro de cada camada (`domain/family/`, `application/family/`). Na primeira implementação (issue #10), entidades, regras, portas, casos de uso e implementações em memória ficaram como arquivos soltos na pasta do contexto, e o papel de cada arquivo na Clean Architecture não aparecia na estrutura.

## Decisão

Dentro de cada contexto de negócio, os arquivos ficam numa pasta com o papel deles:

```
libs/core/src/
  domain/
    shared/                       DomainError e o que todos os contextos usam
    <contexto>/entities/          entidades e objetos de valor, com as regras de cada um
    <contexto>/rules/             regras que não pertencem a uma única entidade (ex.: permissões)
  application/
    ports/                        portas usadas por vários contextos (Clock, IdGenerator)
    <contexto>/ports/             uma porta (interface) por arquivo: repositórios e serviços
    <contexto>/use-cases/         um caso de uso por arquivo, com o tipo de entrada dele
  adapters/
    in-memory/                    implementações em memória das portas e cenários de teste
```

1. **`adapters/in-memory`** só contém implementações em memória das portas, para testes e protótipos. Os adaptadores reais (Drizzle, Better Auth, Vercel Blob) continuam fora do core, em `apps/web/src/server/infrastructure` ([ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md), regra 4). Eles não são exportados no `src/index.ts`.
2. **Direção das dependências:** `adapters` pode importar `application` e `domain`, mas `domain` e `application` não importam `adapters`. Só os arquivos `.spec.ts` podem importar `adapters`.
3. Um arquivo por porta e um arquivo por caso de uso. O teste fica ao lado (`create-family.ts` → `create-family.spec.ts`).

## Alternativas consideradas

- **Manter só a pasta por contexto:** é o que havia, e ficou difícil de ler, porque portas, casos de uso e fakes se misturavam.
- **Pastas por papel no topo (`domain/entities/family/…`):** junta entidades de contextos diferentes e espalha um contexto por várias árvores. Agrupar primeiro por contexto mantém juntas as coisas que mudam juntas.
- **Implementações em memória fora de `src/` (`libs/core/tests/`):** ficariam fora do typecheck do projeto e longe das portas que implementam.

## Consequências

- O papel de cada arquivo aparece no caminho, e um novo contexto (Tarefa, Recompensa) segue o mesmo molde.
- Os imports relativos ficam um nível mais fundos.
- **Sensor:** o `libs/core/eslint.config.mjs` proíbe `domain` e `application` de importar `adapters` (exceto em `.spec.ts`). A regra foi validada com um teste negativo, com um import proibido em cada camada.
- **Guide:** o [guia de convenções](../guias/convencoes-de-codigo.md) e a estrutura em `docs/ARQUITETURA.md` descrevem as pastas.
- O código da issue #5 (Tarefa), aberto em paralelo com a estrutura antiga, precisa ser movido para este molde.
