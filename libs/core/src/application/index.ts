// Camada de aplicação (casos de uso e portas). Ver ADR-0012.
// Importa só de src/domain. Tudo que é externo (banco, relógio, notificações) entra por uma porta
// (interface) declarada aqui e implementada fora do core, nos adaptadores dos apps.
export * from './ports/clock.ts';
export * from './ports/id-generator.ts';
export * from './shared/get-today.ts';
export * from './task/ports.ts';
export * from './task/create-task.ts';
export * from './task/edit-task.ts';
export * from './task/delete-task.ts';
export * from './task/list-occurrences.ts';
export * from './task/offer-choice.ts';
export * from './task/choose-offered-task.ts';
export * from './task/reorder-tasks.ts';
