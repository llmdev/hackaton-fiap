import { FixedClock } from './fixed-clock.ts';
import { InMemoryChildDirectory } from './in-memory-child-directory.ts';
import { InMemoryChoiceRepository } from './in-memory-choice-repository.ts';
import { InMemoryTaskRepository } from './in-memory-task-repository.ts';
import { SequentialIdGenerator } from './sequential-id-generator.ts';

/**
 * Todas as portas dos casos de uso de Tarefa em memória. Por padrão, a família `f1` tem as crianças
 * `ana` e `bia`, a `f2` tem o `caio`, e o relógio está em 17/12/2026 ao meio-dia de São Paulo.
 */
export function inMemoryTaskPorts(
  now = new Date('2026-12-17T12:00:00-03:00'),
  childrenByFamily: Record<string, string[]> = { f1: ['ana', 'bia'], f2: ['caio'] },
) {
  return {
    tasks: new InMemoryTaskRepository(),
    choices: new InMemoryChoiceRepository(),
    children: new InMemoryChildDirectory(childrenByFamily),
    clock: new FixedClock(now),
    ids: new SequentialIdGenerator(),
  };
}
