import { describe, expect, it } from 'vitest';
import { newRequestKey } from './request-key.ts';

describe('newRequestKey', () => {
  it('gera 128 bits em hexadecimal: 12 do instante e 20 do sorteio', () => {
    expect(newRequestKey(0x0123456789ab, () => 0)).toBe('0123456789ab00000000000000000000');
    expect(newRequestKey(1, () => 0.999999)).toBe('000000000001ffffffffffffffffffff');
  });

  it('não repete entre pedidos seguidos', () => {
    const keys = new Set(Array.from({ length: 1000 }, () => newRequestKey()));
    expect(keys.size).toBe(1000);
    for (const key of keys) expect(key).toMatch(/^[0-9a-f]{32}$/);
  });
});
