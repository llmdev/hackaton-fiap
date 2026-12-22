/** Gera o token secreto de um Aparelho vinculado. Implementada fora do core, com gerador criptográfico. */
export interface DeviceTokenGenerator {
  generate(): string;
}
