import { DomainError } from '../../shared/domain-error.ts';

/**
 * Responsável de uma Família. Não há campo de administrador ou de criador:
 * todo Responsável tem as mesmas permissões (spec 002).
 */
export interface Guardian {
  readonly id: string;
  readonly name: string;
  readonly joinedAt: Date;
}

/** Família: agregado que garante ao menos 1 Responsável. */
export interface Family {
  readonly id: string;
  readonly name: string;
  /** Chave da foto no armazenamento privado (ADR-0018); nulo quando a Família não tem foto. */
  readonly photoKey: string | null;
  readonly createdAt: Date;
  readonly guardians: readonly Guardian[];
}

export interface CreateFamilyInput {
  readonly id: string;
  readonly name: string;
  readonly photoKey?: string | null;
  readonly founder: { readonly id: string; readonly name: string };
  readonly now: Date;
}

export const FAMILY_NAME_MAX_LENGTH = 60;

export function createFamily(input: CreateFamilyInput): Family {
  return {
    id: input.id,
    name: validFamilyName(input.name),
    photoKey: input.photoKey ?? null,
    createdAt: input.now,
    guardians: [newGuardian(input.founder, input.now)],
  };
}

export function hasGuardian(family: Family, guardianId: string): boolean {
  return family.guardians.some((guardian) => guardian.id === guardianId);
}

export function findGuardian(family: Family, guardianId: string): Guardian {
  const guardian = family.guardians.find((candidate) => candidate.id === guardianId);
  if (!guardian) {
    throw new DomainError('family.guardian-not-found', 'Este Responsável não faz parte da família.');
  }
  return guardian;
}

export function addGuardian(family: Family, person: { readonly id: string; readonly name: string }, now: Date): Family {
  if (hasGuardian(family, person.id)) {
    throw new DomainError('family.already-member', 'Este Responsável já faz parte da família.');
  }
  return { ...family, guardians: [...family.guardians, newGuardian(person, now)] };
}

/** Remove um Responsável. A Família nunca fica sem Responsável. */
export function removeGuardian(family: Family, guardianId: string): Family {
  findGuardian(family, guardianId);
  if (family.guardians.length <= 1) {
    throw new DomainError('family.last-guardian', 'A família precisa de ao menos um Responsável.');
  }
  return { ...family, guardians: family.guardians.filter((guardian) => guardian.id !== guardianId) };
}

/** Troca o nome da Família, com as mesmas regras da criação. */
export function renameFamily(family: Family, name: string): Family {
  return { ...family, name: validFamilyName(name) };
}

/** Troca a foto da Família (chave no armazenamento) ou volta para sem foto, com nulo. */
export function setFamilyPhoto(family: Family, photoKey: string | null): Family {
  return { ...family, photoKey };
}

function validFamilyName(value: string): string {
  const name = value.trim().replace(/\s+/g, ' ');
  if (name === '') {
    throw new DomainError('family.name-required', 'A família precisa de um nome.');
  }
  if (name.length > FAMILY_NAME_MAX_LENGTH) {
    throw new DomainError('family.name-too-long', `Use até ${FAMILY_NAME_MAX_LENGTH} caracteres no nome.`);
  }
  return name;
}

function newGuardian(person: { readonly id: string; readonly name: string }, now: Date): Guardian {
  const name = person.name.trim();
  if (name === '') {
    throw new DomainError('family.guardian-name-required', 'O Responsável precisa de um nome.');
  }
  return { id: person.id, name, joinedAt: now };
}
