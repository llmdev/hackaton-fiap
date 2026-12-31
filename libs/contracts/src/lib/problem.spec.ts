import { problemSchema } from './problem.ts';

const base = { type: 'about:blank', title: 'Pedido recusado', status: 422, detail: 'Ainda faltam 5 min de foco.', code: 'occurrence.minimum-time-not-reached' };

describe('problem+json', () => {
  it('CA-001-22: guarda quantos segundos de foco ainda faltam, quando o erro traz', () => {
    expect(problemSchema.parse({ ...base, remainingSeconds: 300 })).toEqual({ ...base, remainingSeconds: 300 });
    expect(problemSchema.parse(base)).toEqual(base);
  });

  it('recusa remainingSeconds que não é inteiro', () => {
    expect(problemSchema.safeParse({ ...base, remainingSeconds: 1.5 }).success).toBe(false);
  });
});
