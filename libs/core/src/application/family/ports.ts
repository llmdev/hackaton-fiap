import type { Family } from '../../domain/family/family.ts';
import type { FamilyHistoryEntry } from '../../domain/family/history.ts';
import type { Invite } from '../../domain/family/invite.ts';

export interface FamilyRepository {
  findById(familyId: string): Promise<Family | null>;
  /** Família de que a pessoa é Responsável, se houver (no MVP, no máximo uma). */
  findByGuardianId(guardianId: string): Promise<Family | null>;
  save(family: Family): Promise<void>;
}

export interface InviteRepository {
  findByCode(code: string): Promise<Invite | null>;
  /** O código é único; o adaptador garante isso (índice único no banco). */
  save(invite: Invite): Promise<void>;
}

export interface FamilyHistoryRepository {
  append(entry: FamilyHistoryEntry): Promise<void>;
  /** Todas as entradas da Família, em qualquer ordem. */
  listByFamily(familyId: string): Promise<FamilyHistoryEntry[]>;
}

/** Gera códigos de Convite (6 caracteres de INVITE_CODE_ALPHABET). */
export interface InviteCodeGenerator {
  generate(): string;
}

/** Pessoa autenticada que ainda não tem Família (vem do adaptador de autenticação). */
export interface AuthenticatedPerson {
  readonly userId: string;
  readonly name: string;
}
