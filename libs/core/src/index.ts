// @rotininha/core: o núcleo de negócio do Rotininha (Clean Architecture, ADR-0012).
// domain      → entidades, objetos de valor, regras e erros de domínio
// application → casos de uso e portas (interfaces que os adaptadores implementam)
export * from './domain/index.ts';
export * from './application/index.ts';
