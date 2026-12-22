import type { Family } from '@rotininha/core';

/** Família como as telas do web a mostram: sem a chave interna da foto, só o endereço servido pela API. */
export interface FamilyView {
  readonly name: string;
  /** `/api/familia/foto`, que confere a Família da sessão (ADR-0018); nulo quando não há foto. */
  readonly photoUrl: string | null;
}

export function toFamilyView(family: Pick<Family, 'name' | 'photoKey'>): FamilyView {
  return { name: family.name, photoUrl: family.photoKey ? familyPhotoUrl(family.photoKey) : null };
}

/** A versão (último trecho da chave, que muda a cada foto nova) evita mostrar a foto antiga do cache. */
export function familyPhotoUrl(photoKey: string): string {
  const version = photoKey.split('/').pop() ?? '';
  return `/api/familia/foto?v=${encodeURIComponent(version)}`;
}
