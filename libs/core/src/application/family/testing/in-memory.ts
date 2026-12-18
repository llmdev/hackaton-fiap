// Implementações em memória das portas de Família, para os testes do core (não exportadas no index).
import type { Family } from '../../../domain/family/family.ts';
import type { FamilyHistoryEntry } from '../../../domain/family/history.ts';
import type { Invite } from '../../../domain/family/invite.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { FamilyHistoryRepository, FamilyRepository, InviteCodeGenerator, InviteRepository } from '../ports.ts';

export class InMemoryFamilyRepository implements FamilyRepository {
  private readonly families = new Map<string, Family>();

  async findById(familyId: string): Promise<Family | null> {
    return this.families.get(familyId) ?? null;
  }

  async findByGuardianId(guardianId: string): Promise<Family | null> {
    return [...this.families.values()].find((family) => family.guardians.some((g) => g.id === guardianId)) ?? null;
  }

  async save(family: Family): Promise<void> {
    this.families.set(family.id, family);
  }
}

export class InMemoryInviteRepository implements InviteRepository {
  private readonly invites = new Map<string, Invite>();

  async findByCode(code: string): Promise<Invite | null> {
    return this.invites.get(code) ?? null;
  }

  async save(invite: Invite): Promise<void> {
    this.invites.set(invite.code, invite);
  }
}

export class InMemoryFamilyHistoryRepository implements FamilyHistoryRepository {
  private readonly entries: FamilyHistoryEntry[] = [];

  async append(entry: FamilyHistoryEntry): Promise<void> {
    this.entries.push(entry);
  }

  async listByFamily(familyId: string): Promise<FamilyHistoryEntry[]> {
    return this.entries.filter((entry) => entry.familyId === familyId);
  }
}

/** Relógio controlado pelo teste. */
export class FixedClock implements Clock {
  constructor(private current: Date) {}

  now(): Date {
    return this.current;
  }

  advanceDays(days: number): void {
    this.current = new Date(this.current.getTime() + days * 24 * 60 * 60 * 1000);
  }
}

export class SequentialIds implements IdGenerator {
  private counter = 0;

  next(): string {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}

/** Devolve os códigos na ordem dada. */
export class QueuedInviteCodes implements InviteCodeGenerator {
  constructor(private readonly codes: string[]) {}

  generate(): string {
    const code = this.codes.shift();
    if (code === undefined) throw new Error('Sem códigos de convite na fila do teste.');
    return code;
  }
}

/** Monta todas as portas de Família em memória, com o relógio em 2027-01-01T12:00Z. */
export function familyTestDeps(codes: string[] = ['ABC234', 'DEF567', 'GHJ789']) {
  return {
    families: new InMemoryFamilyRepository(),
    invites: new InMemoryInviteRepository(),
    history: new InMemoryFamilyHistoryRepository(),
    codes: new QueuedInviteCodes(codes),
    clock: new FixedClock(new Date('2027-01-01T12:00:00.000Z')),
    ids: new SequentialIds(),
  };
}
