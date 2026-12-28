import { DomainError } from '../../shared/domain-error.ts';

/**
 * Padrão de desenho (ADR-0017, GLOSSARY): sequência de pontos numa grade 3×3 que a Criança desenha
 * para entrar num Aparelho vinculado. Os pontos são numerados de 0 a 8, linha por linha:
 *
 *   0 1 2
 *   3 4 5
 *   6 7 8
 */
export const PATTERN_GRID_SIZE = 3;
export const PATTERN_POINT_COUNT = PATTERN_GRID_SIZE * PATTERN_GRID_SIZE;
/** Mínimo de pontos de um Padrão de desenho. */
export const MIN_PATTERN_POINTS = 4;

declare const drawnPatternBrand: unique symbol;

/** Padrão já conferido: só sai de `validateDrawnPattern`. */
export type DrawnPattern = readonly number[] & { readonly [drawnPatternBrand]: true };

/** Confere o padrão: pontos da grade, sem repetir e com pelo menos 4 pontos. */
export function validateDrawnPattern(points: readonly number[]): DrawnPattern {
  if (points.some((point) => !Number.isInteger(point) || point < 0 || point >= PATTERN_POINT_COUNT)) {
    throw new DomainError('pattern.out-of-grid', 'O desenho precisa usar só os pontos da grade.');
  }
  if (new Set(points).size !== points.length) {
    throw new DomainError('pattern.repeated-point', 'Cada ponto entra uma vez só no desenho.');
  }
  if (points.length < MIN_PATTERN_POINTS) {
    throw new DomainError('pattern.too-short', `Ligue pelo menos ${MIN_PATTERN_POINTS} pontos.`);
  }
  return [...points] as unknown as DrawnPattern;
}

/** Forma estável de um padrão em texto (`0-1-2-5`), usada para gerar o hash. */
export function serializeDrawnPattern(pattern: DrawnPattern): string {
  return pattern.join('-');
}
