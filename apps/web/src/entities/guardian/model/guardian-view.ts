import type { Guardian } from '@rotininha/core';

/** Responsável como a lista da Família mostra: nome, "(você)" e desde quando está na família. */
export interface GuardianView {
  readonly id: string;
  readonly name: string;
  readonly isMe: boolean;
  readonly joinedLabel: string;
}

const joinedFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

export function toGuardianView(guardian: Guardian, currentGuardianId: string): GuardianView {
  return {
    id: guardian.id,
    name: guardian.name,
    isMe: guardian.id === currentGuardianId,
    joinedLabel: `Na família desde ${joinedFormat.format(guardian.joinedAt)}`,
  };
}
