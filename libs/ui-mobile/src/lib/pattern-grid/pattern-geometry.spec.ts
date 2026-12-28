import { describe, expect, it } from 'vitest';
import { addPoint, dotCenter, hitTest, segmentBetween } from './pattern-geometry.ts';

describe('geometria da grade do Padrão de desenho', () => {
  it('põe cada ponto no centro da sua célula, linha por linha', () => {
    expect(dotCenter(0, 300)).toEqual({ x: 50, y: 50 });
    expect(dotCenter(4, 300)).toEqual({ x: 150, y: 150 });
    expect(dotCenter(5, 300)).toEqual({ x: 250, y: 150 });
    expect(dotCenter(8, 300)).toEqual({ x: 250, y: 250 });
  });

  it('acha o ponto sob o dedo só perto do centro', () => {
    expect(hitTest({ x: 52, y: 48 }, 300)).toBe(0);
    expect(hitTest({ x: 250, y: 260 }, 300)).toBe(8);
    // Na quina da célula, longe do centro: nenhum ponto.
    expect(hitTest({ x: 99, y: 99 }, 300)).toBeNull();
    expect(hitTest({ x: -1, y: 50 }, 300)).toBeNull();
    expect(hitTest({ x: 300, y: 50 }, 300)).toBeNull();
  });

  it('não repete ponto e inclui o do meio quando o dedo pula por cima', () => {
    expect(addPoint([], 0)).toEqual([0]);
    expect(addPoint([0], 2)).toEqual([0, 1, 2]);
    expect(addPoint([0], 8)).toEqual([0, 4, 8]);
    expect(addPoint([1, 0], 2)).toEqual([1, 0, 2]);
    expect(addPoint([0, 1], 1)).toEqual([0, 1]);
    expect(addPoint([0], 5)).toEqual([0, 5]);
  });

  it('calcula o traço entre dois pontos', () => {
    expect(segmentBetween({ x: 0, y: 0 }, { x: 100, y: 0 })).toEqual({ center: { x: 50, y: 0 }, length: 100, angle: 0 });
    expect(segmentBetween({ x: 0, y: 0 }, { x: 0, y: 100 }).angle).toBe(90);
  });
});
