/** Gerador de ids: o formato (UUID etc.) é escolha do adaptador. */
export interface IdGenerator {
  next(): string;
}
