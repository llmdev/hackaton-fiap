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
export * from './ports/idempotency-store.ts';
export * from './occurrence/ports/occurrence-repository.ts';
export * from './occurrence/use-cases/find-occurrence.ts';
export * from './occurrence/use-cases/occurrence-progress.ts';
export * from './occurrence/use-cases/complete-occurrence.ts';
export * from './occurrence/use-cases/confirm-occurrence.ts';
export * from './occurrence/use-cases/request-review.ts';
export * from './occurrence/use-cases/close-day.ts';
export * from './occurrence/ports/time-up-alerts.ts';
export * from './occurrence/use-cases/register-time-up.ts';
export * from './focus/ports/focus-block-repository.ts';
export * from './focus/ports/child-ages.ts';
export * from './focus/use-cases/focus-blocks.ts';
export * from './seeds/ports/seed-ledger.ts';
export * from './seeds/use-cases/adjust-seeds.ts';
export * from './seeds/use-cases/give-gift.ts';
export * from './seeds/use-cases/gift-notices.ts';
export * from './progress/ports/skill-day-repository.ts';
export * from './progress/ports/achievement-repository.ts';
export * from './progress/ports/help-requests.ts';
export * from './progress/use-cases/child-access.ts';
export * from './progress/use-cases/reward-occurrence.ts';
export * from './progress/use-cases/get-child-progress.ts';
export * from './rewards/ports/reward-repository.ts';
export * from './rewards/ports/exchange-request-repository.ts';
export * from './rewards/use-cases/find-exchange-request.ts';
export * from './rewards/use-cases/create-reward.ts';
export * from './rewards/use-cases/request-exchange.ts';
export * from './rewards/use-cases/decide-exchange.ts';
