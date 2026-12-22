import { serializeDrawnPattern, validateDrawnPattern } from './drawn-pattern.ts';

describe('Padrão de desenho', () => {
  it('aceita 4 ou mais pontos da grade 3×3, sem repetir, na ordem desenhada', () => {
    expect(validateDrawnPattern([0, 4, 8, 5])).toEqual([0, 4, 8, 5]);
    expect(validateDrawnPattern([0, 1, 2, 3, 4, 5, 6, 7, 8])).toHaveLength(9);
  });

  it('recusa menos de 4 pontos', () => {
    expect(() => validateDrawnPattern([0, 1, 2])).toThrow(expect.objectContaining({ code: 'pattern.too-short' }));
    expect(() => validateDrawnPattern([])).toThrow(expect.objectContaining({ code: 'pattern.too-short' }));
  });

  it('recusa ponto repetido', () => {
    expect(() => validateDrawnPattern([0, 1, 0, 2])).toThrow(expect.objectContaining({ code: 'pattern.repeated-point' }));
  });

  it('recusa ponto fora da grade', () => {
    for (const points of [[0, 1, 2, 9], [-1, 0, 1, 2], [0, 1, 2, 2.5]]) {
      expect(() => validateDrawnPattern(points)).toThrow(expect.objectContaining({ code: 'pattern.out-of-grid' }));
    }
  });

  it('serializa na ordem do desenho: a ordem faz parte do padrão', () => {
    expect(serializeDrawnPattern(validateDrawnPattern([2, 1, 0, 3]))).toBe('2-1-0-3');
    expect(serializeDrawnPattern(validateDrawnPattern([0, 1, 2, 3]))).not.toBe('2-1-0-3');
  });
});
