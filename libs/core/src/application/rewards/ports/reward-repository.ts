import type { Reward } from '../../../domain/rewards/entities/reward.ts';

/** As Recompensas da loja de cada Família. */
export interface RewardRepository {
  save(reward: Reward): Promise<void>;
  /** Busca pelo id, arquivada ou não: quem chama decide se a arquivada conta (ver `findFamilyReward`). */
  findById(id: string): Promise<Reward | null>;
  /** As Recompensas ativas da Família (as arquivadas ficam de fora), em qualquer ordem. */
  listByFamily(familyId: string): Promise<Reward[]>;
  /** Arquiva a Recompensa (ver `archiveReward`): grava `at` só se ela ainda não estava arquivada. */
  archive(id: string, at: Date): Promise<void>;
}
