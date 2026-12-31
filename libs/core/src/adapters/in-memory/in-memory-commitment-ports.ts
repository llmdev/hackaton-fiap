import { FixedClock } from './fixed-clock.ts';
import { InMemoryChildDirectory } from './in-memory-child-directory.ts';
import { InMemoryCommitmentRepository } from './in-memory-commitment-repository.ts';
import { SequentialIdGenerator } from './sequential-id-generator.ts';

/**
 * Todas as portas dos casos de uso de Compromisso em memória. Por padrão, a família `f1` tem as crianças
 * `ana` e `theo`, a `f2` tem o `caio`, e o relógio está na quarta, 30/12/2026, ao meio-dia de São Paulo.
 * O mapa de crianças é o mesmo objeto passado, para o teste cadastrar uma Criança depois.
 */
export function inMemoryCommitmentPorts(
  now = new Date('2026-12-30T12:00:00-03:00'),
  childrenByFamily: Record<string, string[]> = { f1: ['ana', 'theo'], f2: ['caio'] },
) {
  return {
    commitments: new InMemoryCommitmentRepository(),
    children: new InMemoryChildDirectory(childrenByFamily),
    clock: new FixedClock(now),
    ids: new SequentialIdGenerator(),
  };
}
