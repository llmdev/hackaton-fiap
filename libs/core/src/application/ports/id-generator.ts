/** Gera identificadores únicos. Implementada fora do core. */
export interface IdGenerator {
  next(): string;
}
