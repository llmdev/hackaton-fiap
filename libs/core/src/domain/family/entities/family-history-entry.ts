import type { ActorRole } from '../../access/entities/actor.ts';

/**
 * Ações da Família que ficam no histórico. Em `family.updated` (nome ou foto trocados), o subject é a
 * própria Família, com o nome que ela passou a ter.
 */
export type FamilyHistoryAction = 'family.created' | 'family.updated' | 'invite.created' | 'guardian.joined' | 'guardian.removed';

/**
 * Registro do histórico da Família. O nome de quem agiu (e de quem foi afetado) é gravado
 * no momento da ação, para continuar legível depois que a pessoa sai da Família (spec 002).
 */
export interface FamilyHistoryEntry {
  readonly id: string;
  readonly familyId: string;
  readonly occurredAt: Date;
  readonly action: FamilyHistoryAction;
  readonly actor: { readonly id: string; readonly role: ActorRole; readonly name: string };
  readonly subject: { readonly id: string; readonly name: string } | null;
}

/** Ordem do histórico: do mais antigo para o mais recente; empate pela ordem de gravação. */
export function sortHistory(entries: readonly FamilyHistoryEntry[]): FamilyHistoryEntry[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => a.entry.occurredAt.getTime() - b.entry.occurredAt.getTime() || a.index - b.index)
    .map(({ entry }) => entry);
}
