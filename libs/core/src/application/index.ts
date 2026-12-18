// Camada de aplicação (casos de uso e portas). Ver ADR-0012 e ADR-0024.
// Importa só de src/domain. Tudo que é externo (banco, relógio, notificações) entra por uma porta
// (interface) declarada aqui e implementada fora do core, nos adaptadores dos apps.
// Organização: application/ports (portas usadas por vários contextos) e, por contexto,
// application/<contexto>/ports (uma porta por arquivo) e application/<contexto>/use-cases.
export * from './ports/clock.ts';
export * from './ports/id-generator.ts';
export * from './family/ports/family-repository.ts';
export * from './family/ports/invite-repository.ts';
export * from './family/ports/family-history-repository.ts';
export * from './family/ports/invite-code-generator.ts';
export * from './family/use-cases/authenticated-person.ts';
export * from './family/use-cases/create-family.ts';
export * from './family/use-cases/create-invite.ts';
export * from './family/use-cases/accept-invite.ts';
export * from './family/use-cases/remove-guardian.ts';
export * from './family/use-cases/list-family-history.ts';
