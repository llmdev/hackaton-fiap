// Onde cada erro do core aparece no formulário de Criança.
export type ChildField = 'nickname' | 'birthYear' | 'avatarTone' | 'photo';

const FIELD_BY_CODE: Record<string, ChildField> = {
  'child.nickname-required': 'nickname',
  'child.nickname-too-long': 'nickname',
  'child.birth-year-invalid': 'birthYear',
  'child.avatar-tone-invalid': 'avatarTone',
  'image.empty': 'photo',
  'image.too-large': 'photo',
  'image.unsupported-type': 'photo',
  'image.corrupted': 'photo',
};

/** Campo do formulário a que um código de erro do core se refere; nulo quando é um erro geral. */
export function fieldOfError(code: string): ChildField | null {
  return FIELD_BY_CODE[code] ?? null;
}

/** Mesmo limite do core (ADR-0018), para avisar antes de enviar a foto. */
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
