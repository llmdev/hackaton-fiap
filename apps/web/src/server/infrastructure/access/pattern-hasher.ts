import { serializeDrawnPattern, type DrawnPattern, type PatternHasher } from '@rotininha/core';
import { hashPassword, verifyPassword } from 'better-auth/crypto';

/**
 * Hash do Padrão de desenho com o mesmo scrypt (salt aleatório por hash) que o Better Auth usa nas
 * senhas (ADR-0017, regra 6). O padrão vira texto estável (`0-1-2-5`) antes do hash.
 */
export const scryptPatternHasher: PatternHasher = {
  hash: (pattern: DrawnPattern) => hashPassword(serializeDrawnPattern(pattern)),
  verify: (pattern: DrawnPattern, hash: string) => verifyPassword({ hash, password: serializeDrawnPattern(pattern) }),
};
