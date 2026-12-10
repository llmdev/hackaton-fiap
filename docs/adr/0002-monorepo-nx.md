# ADR-0002: Monorepo com Nx

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha

## Contexto

O Rotininha tem um app web com backend e um app mobile que compartilham tokens de design, regras de domínio e contratos de API. Precisamos versionar tudo junto, rodar só o que foi afetado por uma mudança e impor fronteiras entre módulos de forma automática.

## Decisão

- Um único repositório gerenciado por **Nx**.
- Apps em `apps/` e bibliotecas em `libs/`.
- Cada projeto Nx recebe **tags** de escopo e tipo (ver [ARQUITETURA.md](../ARQUITETURA.md#fronteiras-entre-módulos)), e a regra `@nx/enforce-module-boundaries` do ESLint impõe quem pode importar quem.
- Comandos de verificação rodam via `nx affected`, para que o feedback seja rápido.

## Alternativas consideradas

- **Turborepo:** bom cache, mas não tem fronteiras de módulo por tags nem geradores tão completos.
- **Repositórios separados:** duplicação de contratos e tokens, e mudanças coordenadas ficam caras.

## Consequências

- Uma única versão de cada dependência no repositório (single version policy). O React precisa ser compatível entre Next.js e Expo (ver [ADR-0004](0004-mobile-react-native-expo.md)).
- As fronteiras de módulo viram um sensor computacional: um import proibido falha no lint.
- Geradores do Nx (`nx g`) são o caminho padrão para criar apps e libs.
