import type { Child, ChildAvatarTone } from '@rotininha/core';

/** Criança como as telas do web a mostram: sem a chave interna da foto, só o endereço servido pela API. */
export interface ChildView {
  readonly id: string;
  readonly nickname: string;
  readonly birthYear: number;
  readonly avatarTone: ChildAvatarTone;
  /** `/api/criancas/:id/foto`, que confere a Família (ADR-0018); nulo quando a criança usa o avatar. */
  readonly photoUrl: string | null;
}

export function toChildView(child: Child): ChildView {
  return {
    id: child.id,
    nickname: child.nickname,
    birthYear: child.birthYear,
    avatarTone: child.avatarTone,
    photoUrl: child.photoKey ? childPhotoUrl(child.id, child.photoKey) : null,
  };
}

/** A versão (último trecho da chave, que muda a cada foto nova) evita mostrar a foto antiga do cache. */
export function childPhotoUrl(childId: string, photoKey: string): string {
  const version = photoKey.split('/').pop() ?? '';
  return `/api/criancas/${encodeURIComponent(childId)}/foto?v=${encodeURIComponent(version)}`;
}
