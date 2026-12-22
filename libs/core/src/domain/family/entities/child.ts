import { DomainError } from '../../shared/domain-error.ts';

/** Tons do avatar do design system: a criança sem foto aparece com a inicial sobre um deles. */
export const CHILD_AVATAR_TONES = ['manha', 'tarde', 'noite'] as const;
export type ChildAvatarTone = (typeof CHILD_AVATAR_TONES)[number];

export const CHILD_NICKNAME_MAX_LENGTH = 30;
/** Maior idade aceita no cadastro: o produto é para crianças e adolescentes. */
export const CHILD_MAX_AGE = 17;

/**
 * Criança da Família, com o cadastro mínimo da spec 002: apelido, ano de nascimento e avatar ou foto.
 * Nada de nome completo, documento ou escola (RNF02). O Padrão de desenho e as Preferências chegam
 * nas próprias issues (#17 e #27).
 */
export interface Child {
  readonly id: string;
  readonly familyId: string;
  readonly nickname: string;
  readonly birthYear: number;
  readonly avatarTone: ChildAvatarTone;
  /** Chave da foto no armazenamento privado (ADR-0018); nulo quando a criança usa só o avatar. */
  readonly photoKey: string | null;
  readonly createdAt: Date;
}

export interface ChildProfile {
  readonly nickname: string;
  readonly birthYear: number;
  readonly avatarTone: ChildAvatarTone;
}

export interface CreateChildInput extends ChildProfile {
  readonly id: string;
  readonly familyId: string;
  /** Ano corrente em São Paulo, que limita o ano de nascimento. */
  readonly currentYear: number;
  readonly now: Date;
}

export function createChild(input: CreateChildInput): Child {
  return {
    id: input.id,
    familyId: input.familyId,
    ...validProfile(input, input.currentYear),
    photoKey: null,
    createdAt: input.now,
  };
}

export function updateChildProfile(child: Child, profile: ChildProfile, currentYear: number): Child {
  return { ...child, ...validProfile(profile, currentYear) };
}

export function setChildPhoto(child: Child, photoKey: string | null): Child {
  return { ...child, photoKey };
}

/**
 * Excluir é definitivo, então exige confirmação explícita: o Responsável digita o apelido da criança.
 * Maiúsculas e espaços a mais não contam.
 */
export function assertDeletionConfirmed(child: Child, typedNickname: string): void {
  if (normalize(typedNickname) !== normalize(child.nickname)) {
    throw new DomainError(
      'child.delete-not-confirmed',
      `Para excluir, digite o apelido "${child.nickname}" exatamente como está no cadastro.`,
    );
  }
}

function validProfile(profile: ChildProfile, currentYear: number): ChildProfile {
  const nickname = profile.nickname.trim().replace(/\s+/g, ' ');
  if (nickname === '') {
    throw new DomainError('child.nickname-required', 'Escreva como a criança gosta de ser chamada.');
  }
  if (nickname.length > CHILD_NICKNAME_MAX_LENGTH) {
    throw new DomainError('child.nickname-too-long', `Use até ${CHILD_NICKNAME_MAX_LENGTH} caracteres no apelido.`);
  }
  const oldest = currentYear - CHILD_MAX_AGE;
  if (!Number.isInteger(profile.birthYear) || profile.birthYear < oldest || profile.birthYear > currentYear) {
    throw new DomainError('child.birth-year-invalid', `Escolha um ano de nascimento entre ${oldest} e ${currentYear}.`);
  }
  if (!CHILD_AVATAR_TONES.includes(profile.avatarTone)) {
    throw new DomainError('child.avatar-tone-invalid', 'Escolha uma das cores do avatar.');
  }
  return { nickname, birthYear: profile.birthYear, avatarTone: profile.avatarTone };
}

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
}
