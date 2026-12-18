import { FixedClock } from './fixed-clock.ts';
import { InMemoryFamilyHistoryRepository } from './in-memory-family-history-repository.ts';
import { InMemoryFamilyRepository } from './in-memory-family-repository.ts';
import { InMemoryInviteRepository } from './in-memory-invite-repository.ts';
import { QueuedInviteCodeGenerator } from './queued-invite-code-generator.ts';
import { SequentialIdGenerator } from './sequential-id-generator.ts';

/** Todas as portas dos casos de uso de Família em memória, com o relógio em 2027-01-01T12:00Z. */
export function inMemoryFamilyPorts(codes: string[] = ['ABC234', 'DEF567', 'GHJ789']) {
  return {
    families: new InMemoryFamilyRepository(),
    invites: new InMemoryInviteRepository(),
    history: new InMemoryFamilyHistoryRepository(),
    codes: new QueuedInviteCodeGenerator(codes),
    clock: new FixedClock(new Date('2027-01-01T12:00:00.000Z')),
    ids: new SequentialIdGenerator(),
  };
}
