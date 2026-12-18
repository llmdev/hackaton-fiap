/** Gera códigos de Convite (6 caracteres de INVITE_CODE_ALPHABET). */
export interface InviteCodeGenerator {
  generate(): string;
}
