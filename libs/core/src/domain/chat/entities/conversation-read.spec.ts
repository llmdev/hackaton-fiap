import { advanceRead } from './conversation-read.ts';

const at = new Date('2026-12-17T12:00:00-03:00');
const later = new Date(at.getTime() + 60_000);
const mark = (id: string, when: Date) => ({ familyId: 'f1', childId: 'ana', readerId: 'mom', readerRole: 'responsavel' as const, upTo: { at: when, id } });

describe('marca de leitura', () => {
  it('a primeira leitura cria a marca', () => {
    expect(advanceRead(null, mark('m1', at), later)).toEqual({ ...mark('m1', at), readAt: later });
  });

  it('avança para uma mensagem mais nova e nunca volta', () => {
    const first = advanceRead(null, mark('m2', later), later);

    expect(advanceRead(first, mark('m1', at), later)).toBe(first);
    expect(advanceRead(first, mark('m2', later), later)).toBe(first);
    expect(advanceRead(first, mark('m3', later), later).upTo.id).toBe('m3');
  });
});
