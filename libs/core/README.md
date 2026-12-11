# @rotininha/core

O núcleo de negócio do Rotininha, organizado em camadas de Clean Architecture ([ADR-0012](../../docs/adr/0012-clean-architecture-com-nucleo-em-libs-core.md)).

```
src/
  domain/        entidades, objetos de valor, regras e erros de domínio
  application/   casos de uso e portas (interfaces de repositórios e serviços externos)
```

- `domain` não importa `application`.
- Nenhum arquivo do core importa pacotes externos, nem módulos do Node: o core é TypeScript puro.
- O ESLint deste projeto impõe as duas regras.

Testes: `pnpm nx test core`.
