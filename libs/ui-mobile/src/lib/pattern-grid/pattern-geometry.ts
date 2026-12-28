// Geometria da grade 3×3 do Padrão de desenho: posição dos pontos, ponto sob o dedo e traços entre pontos.
// Pura, sem React, para ser testada à parte. Pontos numerados de 0 a 8, linha por linha (ADR-0017).

export const GRID_SIDE = 3;

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Centro do ponto `index` numa grade quadrada de lado `size`: cada ponto ocupa o centro de uma célula. */
export function dotCenter(index: number, size: number): Point {
  const cell = size / GRID_SIDE;
  return { x: (index % GRID_SIDE) * cell + cell / 2, y: Math.floor(index / GRID_SIDE) * cell + cell / 2 };
}

/**
 * Ponto sob o dedo, ou nulo. Só conta dentro de um raio de 35% da célula em volta do centro: assim
 * dá para passar entre dois pontos na diagonal sem pegar o vizinho.
 */
export function hitTest(touch: Point, size: number): number | null {
  if (touch.x < 0 || touch.y < 0 || touch.x >= size || touch.y >= size) return null;
  const cell = size / GRID_SIDE;
  const index = Math.floor(touch.y / cell) * GRID_SIDE + Math.floor(touch.x / cell);
  const center = dotCenter(index, size);
  return Math.hypot(touch.x - center.x, touch.y - center.y) <= cell * HIT_RADIUS ? index : null;
}

export const HIT_RADIUS = 0.35;

/**
 * Acrescenta o ponto tocado ao desenho. Ponto repetido não entra. Ao pular um ponto no meio do caminho
 * (ex.: de 0 para 2), o do meio entra antes, como nos desenhos de celular.
 */
export function addPoint(points: readonly number[], index: number): number[] {
  if (points.includes(index)) return [...points];
  const last = points.at(-1);
  if (last === undefined) return [index];
  const middle = middlePoint(last, index);
  return middle !== null && !points.includes(middle) ? [...points, middle, index] : [...points, index];
}

function middlePoint(from: number, to: number): number | null {
  const [fx, fy, tx, ty] = [from % GRID_SIDE, Math.floor(from / GRID_SIDE), to % GRID_SIDE, Math.floor(to / GRID_SIDE)];
  if ((fx + tx) % 2 !== 0 || (fy + ty) % 2 !== 0) return null;
  return ((fy + ty) / 2) * GRID_SIDE + (fx + tx) / 2;
}

export interface Segment {
  /** Centro do traço. */
  readonly center: Point;
  readonly length: number;
  /** Ângulo em graus. */
  readonly angle: number;
}

/** Traço entre dois pontos, no formato de uma View girada em volta do próprio centro. */
export function segmentBetween(from: Point, to: Point): Segment {
  return {
    center: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
    length: Math.hypot(to.x - from.x, to.y - from.y),
    angle: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI,
  };
}
