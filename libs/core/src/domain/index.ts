// Camada de domínio (entidades e regras de negócio da empresa). Ver ADR-0012 e ADR-0024.
// Não importa nada de fora de src/domain: nem application, nem adapters, nem pacotes externos.
// Organização: domain/<contexto>/entities (entidades e objetos de valor) e domain/<contexto>/rules
// (regras que não pertencem a uma única entidade). domain/shared tem o que todos os contextos usam.
export * from './shared/domain-error.ts';
export * from './shared/calendar-date.ts';
export * from './shared/image.ts';
export * from './task/entities/skill.ts';
export * from './task/entities/recurrence.ts';
export * from './task/entities/task.ts';
export * from './task/entities/choice.ts';
export * from './task/rules/occurrence-schedule.ts';
export * from './task/rules/task-order.ts';
export * from './task/rules/active-tasks.ts';
export * from './access/entities/actor.ts';
export * from './access/rules/permissions.ts';
export * from './family/entities/family.ts';
export * from './family/entities/invite.ts';
export * from './family/entities/family-history-entry.ts';
export * from './family/entities/child.ts';
export * from './occurrence/rules/confirmation-rule.ts';
export * from './occurrence/entities/occurrence.ts';
export * from './occurrence/entities/occurrence-timing.ts';
export * from './focus/entities/focus-block.ts';
export * from './seeds/entities/seed-entry.ts';
export * from './progress/rules/skill-mastery.ts';
export * from './progress/entities/achievement.ts';
export * from './rewards/entities/reward.ts';
export * from './rewards/entities/exchange-request.ts';
export * from './access/entities/drawn-pattern.ts';
export * from './access/entities/pattern-lock.ts';
export * from './access/entities/linked-device.ts';
export * from './access/entities/child-credential.ts';
// --- Chat da família e "Preciso de ajuda" (spec 004, #25) ---
export * from './chat/entities/quick-messages.ts';
export * from './chat/entities/message.ts';
export * from './chat/entities/help-request.ts';
export * from './chat/entities/conversation-read.ts';
export * from './chat/rules/chat-permissions.ts';
