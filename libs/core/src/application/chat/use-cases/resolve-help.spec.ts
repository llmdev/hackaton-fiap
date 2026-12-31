import { ana, chatDay, dad, mom, zeca } from '../../../adapters/in-memory/chat-scenario.ts';
import { describeSystemEvent } from '../../../domain/chat/entities/message.ts';
import { askHelpUseCase } from './ask-help.ts';
import { listMessagesUseCase } from './list-messages.ts';
import { resolveHelpUseCase } from './resolve-help.ts';

async function withOpenRequest() {
  const deps = await chatDay();
  const { request } = await askHelpUseCase(deps, { actor: ana, source: { kind: 'chat' } });
  return { deps, request };
}

describe('resolver pedido de ajuda', () => {
  it('CA-004-15: um Responsável resolve, o pedido fecha para todos e a Conversa ganha "resolvido por <nome>"', async () => {
    const { deps, request } = await withOpenRequest();

    const resolved = await resolveHelpUseCase(deps, { actor: dad, helpRequestId: request.id });

    expect(resolved).toMatchObject({ status: 'resolved', resolvedBy: { id: 'dad', name: 'Pai' }, resolvedAt: deps.clock.now() });
    for (const reader of [mom, ana]) {
      const page = await listMessagesUseCase(deps, { actor: reader, childId: 'ana' });
      expect(page.openHelpRequests).toEqual([]);
      const last = page.messages.at(-1);
      expect(last?.kind === 'system' && describeSystemEvent(last.event, reader.role)).toBe('Pedido de ajuda resolvido por Pai');
    }
    expect(deps.notices.notices.at(-1)).toEqual({ kind: 'help-resolved', request: resolved });
  });

  it('CA-004-15: a Criança tenta resolver e é recusada', async () => {
    const { deps, request } = await withOpenRequest();

    await expect(resolveHelpUseCase(deps, { actor: ana, helpRequestId: request.id })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    expect(await deps.helpRequests.findById('f1', request.id)).toMatchObject({ status: 'open' });
  });

  it('CA-004-21: Responsável de outra Família não resolve, e nada é gravado', async () => {
    const { deps, request } = await withOpenRequest();
    const messagesBefore = deps.conversations.messages.length;

    await expect(resolveHelpUseCase(deps, { actor: zeca, helpRequestId: request.id })).rejects.toMatchObject({ code: 'help.not-found' });
    expect(await deps.helpRequests.findById('f1', request.id)).toMatchObject({ status: 'open' });
    expect(deps.conversations.messages).toHaveLength(messagesBefore);
  });

  it('dois Responsáveis resolvendo juntos, ou resolver de novo, geram uma só mensagem', async () => {
    const { deps, request } = await withOpenRequest();

    await Promise.all([
      resolveHelpUseCase(deps, { actor: mom, helpRequestId: request.id }),
      resolveHelpUseCase(deps, { actor: dad, helpRequestId: request.id }),
    ]);
    await resolveHelpUseCase(deps, { actor: dad, helpRequestId: request.id });

    const resolvedMessages = deps.conversations.messages.filter((message) => message.kind === 'system' && message.event.kind === 'help-resolved');
    expect(resolvedMessages).toHaveLength(1);
  });
});
