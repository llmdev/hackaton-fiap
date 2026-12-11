import { healthResponseSchema } from './health.ts';

describe('healthResponseSchema', () => {
  it('aceita uma resposta válida', () => {
    const parsed = healthResponseSchema.safeParse({ status: 'ok', timestamp: '2026-12-10T12:00:00.000Z' });
    expect(parsed.success).toBe(true);
  });

  it('rejeita status desconhecido', () => {
    const parsed = healthResponseSchema.safeParse({ status: 'down', timestamp: '2026-12-10T12:00:00.000Z' });
    expect(parsed.success).toBe(false);
  });
});
