import type { Commitment } from '../../../domain/commitment/entities/commitment.ts';

/**
 * Compromissos gravados. Toda leitura e gravação é filtrada pela Família (ADR-0016): um Compromisso de
 * outra Família não é encontrado, não é listado e não é sobrescrito nem apagado.
 */
export interface CommitmentRepository {
  save(commitment: Commitment): Promise<void>;
  findById(familyId: string, id: string): Promise<Commitment | null>;
  listByFamily(familyId: string): Promise<Commitment[]>;
  /** Apaga de vez (o Compromisso não tem histórico). */
  delete(familyId: string, id: string): Promise<void>;
}
