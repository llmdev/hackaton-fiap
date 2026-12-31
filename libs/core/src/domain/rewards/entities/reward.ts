import { DomainError } from '../../shared/domain-error.ts';

/** Recompensa: experiência ou item que a Família oferece na loja, com custo em Sementes (RF07). */
export interface Reward {
  readonly id: string;
  readonly familyId: string;
  readonly name: string;
  /** Custo em Sementes: inteiro positivo. */
  readonly seeds: number;
  /**
   * Quando um Responsável tirou a Recompensa da loja; `null` enquanto está ativa. A Recompensa arquivada
   * não aparece mais nem pode ser pedida, mas não é apagada: os Pedidos de troca guardam o nome e o custo
   * copiados no momento do pedido.
   */
  readonly archivedAt: Date | null;
}

export interface RewardInput {
  readonly id: string;
  readonly familyId: string;
  readonly name: string;
  readonly seeds: number;
}

/** O que o Responsável pode mudar numa Recompensa. */
export interface RewardChanges {
  readonly name?: string;
  readonly seeds?: number;
}

function validName(value: string): string {
  const name = value.trim();
  if (name === '') throw new DomainError('reward.name-required', 'Dê um nome para a recompensa.');
  return name;
}

function validSeeds(seeds: number): number {
  if (!Number.isInteger(seeds) || seeds < 1) {
    throw new DomainError('reward.cost-invalid', 'A recompensa precisa custar pelo menos 1 semente.');
  }
  return seeds;
}

/** Cadastra uma Recompensa: nome obrigatório e custo de pelo menos 1 semente. Começa ativa. */
export function createReward(input: RewardInput): Reward {
  return { ...input, name: validName(input.name), seeds: validSeeds(input.seeds), archivedAt: null };
}

/**
 * Edita nome ou custo, com as mesmas regras do cadastro. Os Pedidos de troca já feitos não mudam: eles
 * guardam o nome e o custo do momento do pedido. Recompensa arquivada não se edita.
 */
export function editReward(reward: Reward, changes: RewardChanges): Reward {
  assertActiveReward(reward);
  return {
    ...reward,
    name: changes.name === undefined ? reward.name : validName(changes.name),
    seeds: changes.seeds === undefined ? reward.seeds : validSeeds(changes.seeds),
  };
}

/** A Recompensa está na loja (não foi arquivada). */
export function isActiveReward(reward: Reward): boolean {
  return reward.archivedAt === null;
}

/** Recompensa arquivada é tratada como inexistente: não aparece, não se pede, não se edita. */
export function assertActiveReward(reward: Reward): void {
  if (!isActiveReward(reward)) throw new DomainError('reward.not-found', 'Recompensa não encontrada.');
}

/** Tira a Recompensa da loja. Arquivar de novo não muda a data. */
export function archiveReward(reward: Reward, at: Date): Reward {
  return reward.archivedAt ? reward : { ...reward, archivedAt: at };
}
