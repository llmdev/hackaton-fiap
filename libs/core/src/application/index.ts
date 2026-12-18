// Camada de aplicação (casos de uso e portas). Ver ADR-0012.
// Importa só de src/domain. Tudo que é externo (banco, relógio, notificações) entra por uma porta
// (interface) declarada aqui e implementada fora do core, nos adaptadores dos apps.
export * from './ports/clock.ts';
export * from './ports/id-generator.ts';
export * from './family/ports.ts';
export * from './family/create-family.ts';
export * from './family/create-invite.ts';
export * from './family/accept-invite.ts';
export * from './family/remove-guardian.ts';
export * from './family/list-family-history.ts';
