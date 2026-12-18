// Camada de aplicação (casos de uso e portas). Ver ADR-0012 e ADR-0024.
// Importa só de src/domain. Tudo que é externo (banco, relógio, notificações) entra por uma porta
// (interface) declarada aqui e implementada fora do core, nos adaptadores dos apps.
// Organização: application/ports (portas usadas por vários contextos) e, por contexto,
// application/<contexto>/ports (uma porta por arquivo) e application/<contexto>/use-cases.
export * from './ports/clock.ts';
export * from './ports/id-generator.ts';
export * from './task/ports/task-repository.ts';
export * from './task/ports/choice-repository.ts';
export * from './task/ports/child-directory.ts';
export * from './task/use-cases/get-today.ts';
export * from './task/use-cases/create-task.ts';
export * from './task/use-cases/edit-task.ts';
export * from './task/use-cases/delete-task.ts';
export * from './task/use-cases/list-occurrences.ts';
export * from './task/use-cases/offer-choice.ts';
export * from './task/use-cases/choose-task.ts';
export * from './task/use-cases/reorder-tasks.ts';
