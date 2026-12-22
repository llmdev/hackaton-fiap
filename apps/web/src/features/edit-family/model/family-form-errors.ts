// Onde cada erro do core aparece no formulário da Família.
export type FamilyField = 'name' | 'photo';

const FIELD_BY_CODE: Record<string, FamilyField> = {
  'family.name-required': 'name',
  'family.name-too-long': 'name',
  'image.empty': 'photo',
  'image.too-large': 'photo',
  'image.unsupported-type': 'photo',
  'image.corrupted': 'photo',
};

/** Campo do formulário a que um código de erro do core se refere; nulo quando é um erro geral. */
export function fieldOfError(code: string): FamilyField | null {
  return FIELD_BY_CODE[code] ?? null;
}

/** Mesmo limite do core (ADR-0018), para avisar antes de enviar a foto. */
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
