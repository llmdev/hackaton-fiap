import type { ChildCredential } from '../../../domain/access/entities/child-credential.ts';

/** Credenciais de acesso das Crianças. Toda leitura e escrita é filtrada pela Família (ADR-0016). */
export interface ChildCredentialRepository {
  find(familyId: string, childId: string): Promise<ChildCredential | null>;
  listByFamily(familyId: string): Promise<ChildCredential[]>;
  save(credential: ChildCredential): Promise<void>;
  /**
   * Soma um erro de forma atômica e devolve o total depois da soma, para dois erros ao mesmo tempo
   * não contarem como um só.
   */
  incrementFailedAttempts(familyId: string, childId: string): Promise<number>;
  /**
   * Família de uma Criança, sem saber a Família antes: só para converter a sessão da Criança em Actor.
   * Nulo quando o id não é de uma Criança.
   */
  findFamilyOfChild(childId: string): Promise<string | null>;
}
