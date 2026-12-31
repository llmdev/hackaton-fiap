import type { CommitmentRepository } from '../../application/commitment/ports/commitment-repository.ts';
import type { Commitment } from '../../domain/commitment/entities/commitment.ts';

/** Compromissos em memória, filtrados pela Família como o repositório do banco (ADR-0016). */
export class InMemoryCommitmentRepository implements CommitmentRepository {
  private readonly commitments = new Map<string, Commitment>();

  async save(commitment: Commitment): Promise<void> {
    const existing = this.commitments.get(commitment.id);
    if (existing && existing.familyId !== commitment.familyId) {
      throw new Error(`O compromisso ${commitment.id} é de outra família.`);
    }
    this.commitments.set(commitment.id, commitment);
  }

  async findById(familyId: string, id: string): Promise<Commitment | null> {
    const commitment = this.commitments.get(id);
    return commitment && commitment.familyId === familyId ? commitment : null;
  }

  async listByFamily(familyId: string): Promise<Commitment[]> {
    return [...this.commitments.values()].filter((commitment) => commitment.familyId === familyId);
  }

  async delete(familyId: string, id: string): Promise<void> {
    if (this.commitments.get(id)?.familyId === familyId) this.commitments.delete(id);
  }
}
