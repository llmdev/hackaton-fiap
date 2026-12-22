import type { Child } from '../../../domain/family/entities/child.ts';

/** Crianças de uma Família. Toda leitura e escrita é filtrada pela Família (isolamento, ADR-0016). */
export interface ChildRepository {
  save(child: Child): Promise<void>;
  findById(familyId: string, childId: string): Promise<Child | null>;
  /** Da mais antiga para a mais recente no cadastro. */
  listByFamily(familyId: string): Promise<Child[]>;
  /**
   * Exclusão definitiva (CA-002-09): apaga a Criança e tudo o que é dela (Ocorrências, sementes,
   * conquistas, preferências, mensagens). A foto fica de fora: quem a apaga é o caso de uso, no FileStorage.
   */
  delete(familyId: string, childId: string): Promise<void>;
}
