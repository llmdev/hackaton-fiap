// Cenário comum aos testes dos casos de uso de Ocorrência (não exportado no index).
import type { Actor } from '../../domain/access/entities/actor.ts';
import type { TaskInput } from '../../domain/task/entities/task.ts';
import { InMemoryAchievementRepository } from './in-memory-achievement-repository.ts';
import { InMemoryExchangeRequestRepository } from './in-memory-exchange-request-repository.ts';
import { InMemoryHelpRequests } from './in-memory-help-requests.ts';
import { InMemoryIdempotencyStore } from './in-memory-idempotency-store.ts';
import { InMemoryOccurrenceRepository } from './in-memory-occurrence-repository.ts';
import { InMemoryRewardRepository } from './in-memory-reward-repository.ts';
import { InMemorySeedLedger } from './in-memory-seed-ledger.ts';
import { InMemorySkillDayRepository } from './in-memory-skill-day-repository.ts';
import { anaWithTasks } from './task-scenario.ts';

export const ana: Actor = { role: 'crianca', id: 'ana', familyId: 'f1' };
export const mom: Actor = { role: 'responsavel', id: 'mom', familyId: 'f1' };
export const dad: Actor = { role: 'responsavel', id: 'dad', familyId: 'f1' };

/**
 * As portas de Tarefa (ver `anaWithTasks`) mais as de Ocorrência: repositório, idempotência,
 * Livro de Sementes, dias de domínio, Conquistas, pedidos de ajuda, Recompensas e Pedidos de troca em memória. As Tarefas da `ana` têm ids `id-1`, `id-2`, …
 */
export async function anaDay(inputs: readonly TaskInput[], now?: Date) {
  const taskPorts = await anaWithTasks(inputs, now);
  return {
    ...taskPorts,
    occurrences: new InMemoryOccurrenceRepository(),
    idempotency: new InMemoryIdempotencyStore(),
    seeds: new InMemorySeedLedger(),
    skillDays: new InMemorySkillDayRepository(),
    achievements: new InMemoryAchievementRepository(),
    helpRequests: new InMemoryHelpRequests(),
    rewards: new InMemoryRewardRepository(),
    exchangeRequests: new InMemoryExchangeRequestRepository(),
  };
}
