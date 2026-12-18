/**
 * Entrada dos casos de uso de quem ainda não tem Família (criar Família, aceitar Convite).
 * Vem do adaptador de autenticação; não é um Actor porque ainda não há familyId.
 */
export interface AuthenticatedPerson {
  readonly userId: string;
  readonly name: string;
}
