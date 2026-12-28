import type { ChildCredential } from '../../../domain/access/entities/child-credential.ts';

/** Credenciais de acesso das Crianças. Toda leitura e escrita é filtrada pela Família (ADR-0016). */
export interface ChildCredentialRepository {
  find(familyId: string, childId: string): Promise<ChildCredential | null>;
  listByFamily(familyId: string): Promise<ChildCredential[]>;
  save(credential: ChildCredential): Promise<void>;
  /**
   * Reserva uma tentativa de login antes de verificar o desenho (ADR-0028): soma 1 ao contador num só
   * comando atômico, só se o login não estiver pausado em `now`, e devolve o número da tentativa.
   * Nulo quando está pausado (ou não há credencial). Pedidos simultâneos recebem números diferentes.
   */
  reserveAttempt(familyId: string, childId: string, now: Date): Promise<number | null>;
  /**
   * Zera o contador depois de um acerto, só se nenhuma outra tentativa foi reservada depois desta
   * (`failed_attempts = attempt`) e o login não foi pausado nesse meio-tempo.
   */
  clearAttempts(familyId: string, childId: string, attempt: number, now: Date): Promise<void>;
  /**
   * Pausa o login até `lockedUntil` e zera o contador, só se não houver pausa vigente em `now`.
   * Devolve a pausa que vale (a nova ou a que já estava) e se foi esta chamada que pausou.
   */
  pauseIfUnpaused(familyId: string, childId: string, lockedUntil: Date, now: Date): Promise<{ lockedUntil: Date; paused: boolean }>;
  /**
   * Família de uma Criança, sem saber a Família antes: só para converter a sessão da Criança em Actor.
   * Nulo quando o id não é de uma Criança.
   */
  findFamilyOfChild(childId: string): Promise<string | null>;
}
