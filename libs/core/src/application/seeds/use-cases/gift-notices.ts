import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import { type GiftSeedEntry, markGiftSeen, type SeedEntry } from '../../../domain/seeds/entities/seed-entry.ts';
import type { Clock } from '../../ports/clock.ts';
import type { SeedLedger } from '../ports/seed-ledger.ts';

function unseenGifts(entries: readonly SeedEntry[], familyId: string): GiftSeedEntry[] {
  return entries.filter((entry): entry is GiftSeedEntry => entry.kind === 'gift' && entry.familyId === familyId && entry.seenAt === null);
}

/** Os Brindes que a criança ainda não viu: a tela mostra "Você ganhou um brinde!" para cada um. */
export async function listGiftNoticesUseCase(deps: { readonly seeds: SeedLedger }, command: { readonly actor: Actor }): Promise<GiftSeedEntry[]> {
  const { actor } = command;
  assertChild(actor);
  return unseenGifts(await deps.seeds.listByChild(actor.id), actor.familyId);
}

/** A criança viu os avisos de Brinde: eles param de aparecer. Ver de novo não muda nada. */
export async function acknowledgeGiftsUseCase(
  deps: { readonly seeds: SeedLedger; readonly clock: Clock },
  command: { readonly actor: Actor },
): Promise<void> {
  const { actor } = command;
  assertChild(actor);
  const at = deps.clock.now();
  for (const gift of unseenGifts(await deps.seeds.listByChild(actor.id), actor.familyId)) {
    await deps.seeds.save(markGiftSeen(gift, at));
  }
}
