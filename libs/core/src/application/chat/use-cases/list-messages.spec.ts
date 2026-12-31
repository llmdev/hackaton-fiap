import { ana, bia, chatDay, mom, zeca } from '../../../adapters/in-memory/chat-scenario.ts';
import { cursorOf, type Message } from '../../../domain/chat/entities/message.ts';
import { listMessagesUseCase } from './list-messages.ts';
import { sendMessageUseCase } from './send-message.ts';

async function conversationWith(count: number) {
  const deps = await chatDay();
  for (let index = 1; index <= count; index += 1) {
    await sendMessageUseCase(deps, { actor: index % 2 ? ana : mom, childId: 'ana', requestKey: `k${index}`, content: { kind: 'text', text: `msg ${index}` } });
    deps.clock.advanceMinutes(1);
  }
  return deps;
}

const texts = (messages: readonly Message[]) => messages.map((message) => message.text);
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => `msg ${from + index}`);

describe('listar mensagens', () => {
  it('CA-004-05: com 120 mensagens, abre com as 50 mais recentes e as anteriores vêm de 50 em 50, sem repetir', async () => {
    const deps = await conversationWith(120);

    const latest = await listMessagesUseCase(deps, { actor: mom, childId: 'ana' });
    expect(texts(latest.messages)).toEqual(range(71, 120));
    expect(latest.hasMore).toBe(true);

    const [oldestShown] = latest.messages;
    if (!oldestShown) throw new Error('página vazia');
    const before = await listMessagesUseCase(deps, { actor: mom, childId: 'ana', query: { kind: 'before', cursor: cursorOf(oldestShown) } });
    expect(texts(before.messages)).toEqual(range(21, 70));
    expect(before.hasMore).toBe(true);

    const [oldest] = before.messages;
    if (!oldest) throw new Error('página vazia');
    const last = await listMessagesUseCase(deps, { actor: mom, childId: 'ana', query: { kind: 'before', cursor: cursorOf(oldest) } });
    expect(texts(last.messages)).toEqual(range(1, 20));
    expect(last.hasMore).toBe(false);
  });

  it('o polling pede só as mensagens depois da última recebida', async () => {
    const deps = await conversationWith(3);
    const { messages } = await listMessagesUseCase(deps, { actor: ana, childId: 'ana' });
    const lastSeen = messages.at(-1);
    if (!lastSeen) throw new Error('página vazia');

    await sendMessageUseCase(deps, { actor: mom, childId: 'ana', requestKey: 'nova', content: { kind: 'text', text: 'nova' } });
    const after = await listMessagesUseCase(deps, { actor: ana, childId: 'ana', query: { kind: 'after', cursor: cursorOf(lastSeen) } });

    expect(texts(after.messages)).toEqual(['nova']);
    expect(after.hasMore).toBe(false);
  });

  it('mensagens no mesmo instante saem pela ordem do id e o cursor não pula nenhuma', async () => {
    const deps = await chatDay();
    for (const key of ['a', 'b', 'c']) {
      await sendMessageUseCase(deps, { actor: ana, childId: 'ana', requestKey: key, content: { kind: 'text', text: key } });
    }
    const all = (await listMessagesUseCase(deps, { actor: ana, childId: 'ana' })).messages;
    const [first] = all;
    if (!first) throw new Error('página vazia');

    const after = await listMessagesUseCase(deps, { actor: ana, childId: 'ana', query: { kind: 'after', cursor: cursorOf(first) } });

    expect(texts(after.messages)).toEqual(texts(all.slice(1)));
  });

  it('CA-004-20: a Criança A não lê a Conversa da Criança B', async () => {
    const deps = await conversationWith(1);

    await expect(listMessagesUseCase(deps, { actor: bia, childId: 'ana' })).rejects.toMatchObject({ code: 'access.other-child' });
  });

  it('CA-004-21: Responsável de outra Família não lê a Conversa', async () => {
    const deps = await conversationWith(1);

    await expect(listMessagesUseCase(deps, { actor: zeca, childId: 'ana' })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });
});
