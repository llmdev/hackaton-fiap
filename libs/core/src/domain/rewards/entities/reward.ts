import { DomainError } from '../../shared/domain-error.ts';

/** Recompensa: experiência ou item que a Família oferece na loja, com custo em Sementes (RF07). */
export interface Reward {
  readonly id: string;
  readonly familyId: string;
  readonly name: string;
  /** Custo em Sementes: inteiro positivo. */
  readonly seeds: number;
}

export interface RewardInput {
  readonly id: string;
  readonly familyId: string;
  readonly name: string;
  readonly seeds: number;
}

/** Cadastra uma Recompensa: nome obrigatório e custo de pelo menos 1 semente. */
export function createReward(input: RewardInput): Reward {
  const name = input.name.trim();
  if (name === '') throw new DomainError('reward.name-required', 'Dê um nome para a recompensa.');
  if (!Number.isInteger(input.seeds) || input.seeds < 1) {
    throw new DomainError('reward.cost-invalid', 'A recompensa precisa custar pelo menos 1 semente.');
  }
  return { ...input, name };
}
