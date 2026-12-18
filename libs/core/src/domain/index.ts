// Camada de domínio (entidades e regras de negócio da empresa). Ver ADR-0012 e ADR-0024.
// Não importa nada de fora de src/domain: nem application, nem adapters, nem pacotes externos.
// Organização: domain/<contexto>/entities (entidades e objetos de valor) e domain/<contexto>/rules
// (regras que não pertencem a uma única entidade). domain/shared tem o que todos os contextos usam.
export * from './shared/domain-error.ts';
export * from './access/entities/actor.ts';
export * from './access/rules/permissions.ts';
export * from './family/entities/family.ts';
export * from './family/entities/invite.ts';
export * from './family/entities/family-history-entry.ts';
