import { ana, bia, chatDay, dad, mom, zeca } from '../../../adapters/in-memory/chat-scenario.ts';
import { cursorOf } from '../../../domain/chat/entities/message.ts';
import { markReadUseCase } from './mark-read.ts';
import { sendMessageUseCase } from './send-message.ts';
import { unreadCountsUseCase } from './unread-counts.ts';

const send = (deps: Awaited<ReturnType<typeof chatDay>>, actor: typeof ana, key: string, childId = 'ana') =>
  sendMessageUseCase(deps, { actor, childId, requestKey: key, content: { kind: 'text', text: key } });

describe('mensagens não lidas', () => {
  it('CA-004-18: o Responsável A abre a Conversa e a não lida some só para ele; B continua com ela', async () => {
    const deps = await chatDay();
    await send(deps, ana, 'oi');

    expect(await unreadCountsUseCase(deps, { actor: mom })).toEqual([
      { childId: 'ana', unread: 1 },
      { childId: 'bia', unread: 0 },
    ]);

    await markReadUseCase(deps, { actor: mom, childId: 'ana' });

    expect(await unreadCountsUseCase(deps, { actor: mom })).toContainEqual({ childId: 'ana', unread: 0 });
    expect(await unreadCountsUseCase(deps, { actor: dad })).toContainEqual({ childId: 'ana', unread: 1 });
  });

  it('a Criança vê a contagem da própria Conversa, sem contar as mensagens dela', async () => {
    const deps = await chatDay();
    await send(deps, ana, 'oi');
    deps.clock.advanceMinutes(1);
    await send(deps, mom, 'oi, filha');

    expect(await unreadCountsUseCase(deps, { actor: ana })).toEqual([{ childId: 'ana', unread: 1 }]);
  });

  it('a marca nunca volta nem passa da mensagem mais recente', async () => {
    const deps = await chatDay();
    const first = await send(deps, ana, 'um');
    deps.clock.advanceMinutes(1);
    const second = await send(deps, ana, 'dois');

    await markReadUseCase(deps, { actor: mom, childId: 'ana' });
    const back = await markReadUseCase(deps, { actor: mom, childId: 'ana', upTo: cursorOf(first) });
    expect(back?.upTo).toEqual(cursorOf(second));

    const fresh = await markReadUseCase(deps, { actor: dad, childId: 'ana', upTo: { at: new Date('2030-01-01T00:00:00Z'), id: 'x' } });
    expect(fresh?.upTo).toEqual(cursorOf(second));
  });

  it('Conversa vazia não tem o que marcar', async () => {
    const deps = await chatDay();

    expect(await markReadUseCase(deps, { actor: mom, childId: 'ana' })).toBeNull();
  });

  it('CA-004-20 e CA-004-21: ninguém marca nem conta a Conversa de outra Criança ou de outra Família', async () => {
    const deps = await chatDay();

    await expect(markReadUseCase(deps, { actor: bia, childId: 'ana' })).rejects.toMatchObject({ code: 'access.other-child' });
    await expect(markReadUseCase(deps, { actor: zeca, childId: 'ana' })).rejects.toMatchObject({ code: 'child.not-in-family' });
    expect(await unreadCountsUseCase(deps, { actor: zeca })).toEqual([{ childId: 'caio', unread: 0 }]);
  });
});
