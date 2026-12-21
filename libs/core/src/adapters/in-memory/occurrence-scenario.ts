// Cenário comum aos testes dos casos de uso de Ocorrência (não exportado no index).
import type { Actor } from '../../domain/access/entities/actor.ts';
import type { TaskInput } from '../../domain/task/entities/task.ts';
import { FixedSkillLevels } from './fixed-skill-levels.ts';
import { InMemoryIdempotencyStore } from './in-memory-idempotency-store.ts';
import { InMemoryOccurrenceRepository } from './in-memory-occurrence-repository.ts';
import { InMemorySeedLedger } from './in-memory-seed-ledger.ts';
import { anaWithTasks } from './task-scenario.ts';

export const ana: Actor = { role: 'crianca', id: 'ana', familyId: 'f1' };
export const mom: Actor = { role: 'responsavel', id: 'mom', familyId: 'f1' };
export const dad: Actor = { role: 'responsavel', id: 'dad', familyId: 'f1' };

/**
 * As portas de Tarefa (ver `anaWithTasks`) mais as de Ocorrência: repositório, idempotência,
 * Livro de Sementes e níveis em memória. As Tarefas da `ana` têm ids `id-1`, `id-2`, …
 */
export async function anaDay(inputs: readonly TaskInput[], now?: Date) {
  const taskPorts = await anaWithTasks(inputs, now);
  return {
    ...taskPorts,
    occurrences: new InMemoryOccurrenceRepository(),
    idempotency: new InMemoryIdempotencyStore(),
    seeds: new InMemorySeedLedger(),
    skillLevels: new FixedSkillLevels(),
  };
}
