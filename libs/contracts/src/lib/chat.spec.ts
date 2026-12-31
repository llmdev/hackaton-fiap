import {
  askHelpSchema,
  encodeMessageCursor,
  helpRequestSchema,
  listMessagesQuerySchema,
  messageCursorSchema,
  messagePageSchema,
  sendMessageSchema,
} from './chat.ts';

describe('schemas do chat', () => {
  it('CA-004-03: texto vazio, só com espaços ou com 501 caracteres é recusado; as pontas saem', () => {
    for (const text of ['', '   ', 'a'.repeat(501)]) {
      expect(sendMessageSchema.safeParse({ kind: 'text', requestKey: 'k1', text }).success).toBe(false);
    }
    expect(sendMessageSchema.parse({ kind: 'text', requestKey: 'k1', text: '  Oi  ' })).toEqual({ kind: 'text', requestKey: 'k1', text: 'Oi' });
  });

  it('CA-004-04: todo envio leva a chave de idempotência do cliente', () => {
    expect(sendMessageSchema.safeParse({ kind: 'text', text: 'Oi' }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ kind: 'quick', requestKey: ' ', quickId: 'done' }).success).toBe(false);
  });

  it('mensagem rápida só com id das listas fixas', () => {
    expect(sendMessageSchema.parse({ kind: 'quick', requestKey: 'k1', quickId: 'well-done' })).toMatchObject({ quickId: 'well-done' });
    expect(sendMessageSchema.safeParse({ kind: 'quick', requestKey: 'k1', quickId: 'oba' }).success).toBe(false);
  });

  it('o cursor vai e volta pela URL, com qualquer id', () => {
    const cursor = { at: new Date('2026-12-17T15:00:00.000Z'), id: 'abc~1' };

    expect(messageCursorSchema.parse(encodeMessageCursor(cursor))).toEqual(cursor);
    for (const bad of ['', 'abc', '2026-12-17T15:00:00.000Z~', 'ontem~m1']) {
      expect(messageCursorSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('a consulta aceita before ou after, não os dois', () => {
    const cursor = encodeMessageCursor({ at: new Date('2026-12-17T15:00:00.000Z'), id: 'm1' });

    expect(listMessagesQuerySchema.parse({})).toEqual({});
    expect(listMessagesQuerySchema.parse({ after: cursor }).after).toEqual({ at: new Date('2026-12-17T15:00:00.000Z'), id: 'm1' });
    expect(listMessagesQuerySchema.safeParse({ before: cursor, after: cursor }).success).toBe(false);
  });

  it('CA-004-09: o pedido pela Tarefa leva a etapa na tela; sem etapa, fica nula', () => {
    expect(askHelpSchema.parse({ source: 'task', taskId: 't1', step: 2 })).toEqual({ source: 'task', taskId: 't1', step: 2 });
    expect(askHelpSchema.parse({ source: 'task', taskId: 't1' })).toEqual({ source: 'task', taskId: 't1', step: null });
    expect(askHelpSchema.parse({ source: 'chat' })).toEqual({ source: 'chat' });
    expect(askHelpSchema.safeParse({ source: 'task', taskId: 't1', step: 0 }).success).toBe(false);
  });

  it('a página traz no máximo 50 mensagens e o cartão do pedido com Tarefa, etapa e descrição', () => {
    const request = {
      id: 'h1',
      childId: 'ana',
      status: 'open',
      occurrenceId: 't1@2026-12-17',
      taskId: 't1',
      taskTitle: 'Lição de casa',
      step: { number: 2, total: 4, description: 'Ler o exercício' },
      askedAt: '2026-12-17T15:00:00.000Z',
      resolvedAt: null,
      resolvedBy: null,
    };
    const message = {
      id: 'm1',
      childId: 'ana',
      kind: 'system',
      author: null,
      text: 'Ana pediu ajuda em Lição de casa, etapa 2 de 4',
      quickId: null,
      event: { kind: 'help-asked', helpRequestId: 'h1', childName: 'Ana', taskTitle: 'Lição de casa', step: { number: 2, total: 4 } },
      at: '2026-12-17T15:00:00.000Z',
    };

    expect(helpRequestSchema.parse(request)).toEqual(request);
    expect(messagePageSchema.parse({ messages: [message], hasMore: false, openHelpRequests: [request] }).messages).toHaveLength(1);
    expect(messagePageSchema.safeParse({ messages: Array(51).fill(message), hasMore: true, openHelpRequests: [] }).success).toBe(false);
  });
});
