import type { Actor } from '../../../domain/access/entities/actor.ts';
import { createGift, type GiftSeedEntry } from '../../../domain/seeds/entities/seed-entry.ts';
import type { Clock } from '../../ports/clock.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import { assertGuardianOfChild } from '../../progress/use-cases/child-access.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { SeedLedger } from '../ports/seed-ledger.ts';

export interface GiveGiftCommand {
  readonly actor: Actor;
  readonly childId: string;
  readonly seeds: number;
  readonly reason?: string | null;
}

export interface GiveGiftDeps {
  readonly seeds: SeedLedger;
  readonly children: ChildDirectory;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/**
 * Brinde: um Responsável dá de 1 a 10 sementes de surpresa, por esforço (como blocos de foco). O livro guarda
 * autor e data, e a criança vê o aviso do Brinde até abri-lo (ver `listGiftNoticesUseCase`).
 */
export async function giveGiftUseCase(deps: GiveGiftDeps, command: GiveGiftCommand): Promise<GiftSeedEntry> {
  const { actor, childId, seeds, reason } = command;
  await assertGuardianOfChild(deps.children, actor, childId);
  const gift = createGift({ id: deps.ids.next(), familyId: actor.familyId, childId, seeds, reason, by: actor.id, at: deps.clock.now() });
  await deps.seeds.add(gift);
  return gift;
}
