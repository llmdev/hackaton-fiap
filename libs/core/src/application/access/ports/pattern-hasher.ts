import type { DrawnPattern } from '../../../domain/access/entities/drawn-pattern.ts';

/** Hash do Padrão de desenho (scrypt com salt por Criança, ADR-0017). O padrão nunca é guardado. */
export interface PatternHasher {
  hash(pattern: DrawnPattern): Promise<string>;
  verify(pattern: DrawnPattern, hash: string): Promise<boolean>;
}
