import { ana, bia, chatDay, dad, mom, zeca } from '../../../adapters/in-memory/chat-scenario.ts';
import { InMemoryIdempotencyStore } from '../../../adapters/in-memory/in-memory-idempotency-store.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { startOccurrenceUseCase } from '../../occurrence/use-cases/occurrence-progress.ts';
import type { IdempotencyStore } from '../../ports/idempotency-store.ts';
import { listMessagesUseCase } from './list-messages.ts';
import { sendMessageUseCase } from './send-message.ts';

const text = (value: string) => ({ kind: 'text', text: value }) as const;

describe('enviar mensagem', () => {
  it('CA-004-01: a mensagem de um Responsável é lida pelo outro e pela Criança, com nome do autor e horário', async () => {
    const deps = await chatDay();

    await sendMessageUseCase(deps, { actor: mom, childId: 'ana', requestKey: 'k1', content: text('Já chego, filha') });

    for (const reader of [dad, ana]) {
      const { messages } = await listMessagesUseCase(deps, { actor: reader, childId: 'ana' });
      expect(messages).toEqual([
        expect.objectContaining({ text: 'Já chego, filha', author: { role: 'responsavel', id: 'mom', name: 'Mãe' }, at: deps.clock.now() }),
      ]);
    }
    expect(deps.notices.notices).toEqual([{ kind: 'message-sent', message: expect.objectContaining({ text: 'Já chego, filha' }) }]);
  });

  it('CA-004-03: mensagem vazia, só com espaços ou com 501 caracteres é recusada e nada é gravado', async () => {
    const deps = await chatDay();

    for (const [index, value] of ['', '    ', 'a'.repeat(501)].entries()) {
      await expect(sendMessageUseCase(deps, { actor: ana, childId: 'ana', requestKey: `k${index}`, content: text(value) })).rejects.toMatchObject({
        code: 'message.text-invalid',
      });
    }
    expect(deps.conversations.messages).toEqual([]);
    expect(deps.notices.notices).toEqual([]);
  });

  it('CA-004-04: a mesma mensagem enviada duas vezes com a mesma chave vira uma só', async () => {
    const deps = await chatDay();
    const command = { actor: ana, childId: 'ana', requestKey: 'toque-1', content: text('Oi!') };

    const [first, second] = await Promise.all([sendMessageUseCase(deps, command), sendMessageUseCase(deps, command)]);
    const third = await sendMessageUseCase(deps, command);

    expect(deps.conversations.messages).toHaveLength(1);
    expect(second).toEqual(first);
    expect(third).toEqual(first);
    expect(deps.notices.notices).toHaveLength(1);
  });

  it('a chave de idempotência é por Conversa e leva a Família e a Criança como donas', async () => {
    const deps = await chatDay();
    const calls: unknown[][] = [];
    const memory = new InMemoryIdempotencyStore();
    const idempotency: IdempotencyStore = {
      once: (...args: Parameters<IdempotencyStore['once']>) => {
        calls.push(args);
        return memory.once(...args);
      },
    };

    await sendMessageUseCase({ ...deps, idempotency }, { actor: mom, childId: 'ana', requestKey: 'k1', content: text('Oi') });
    await sendMessageUseCase({ ...deps, idempotency }, { actor: mom, childId: 'bia', requestKey: 'k1', content: text('Oi') });

    expect(calls.map(([key, , owner]) => [key, owner])).toEqual([
      ['chat.message:ana:k1', { familyId: 'f1', childId: 'ana' }],
      ['chat.message:bia:k1', { familyId: 'f1', childId: 'bia' }],
    ]);
    expect(deps.conversations.messages).toHaveLength(2);
  });

  it('CA-004-07: "Terminei!" aparece na Conversa e não muda o estado da Ocorrência nem o saldo', async () => {
    const deps = await chatDay([taskInput('Lição de casa', { confirmation: { kind: 'autonomous' } })]);
    const started = await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    const message = await sendMessageUseCase(deps, { actor: ana, childId: 'ana', requestKey: 'k1', content: { kind: 'quick', quickId: 'done' } });

    expect(message).toMatchObject({ kind: 'quick', quickId: 'done', text: 'Terminei!', author: { name: 'Ana' } });
    expect(await deps.occurrences.findById(started.id)).toEqual(started);
    expect(deps.seeds.entries).toEqual([]);
  });

  it('"Preciso de ajuda" não é enviado como mensagem: é o caso de uso de pedir ajuda', async () => {
    const deps = await chatDay();

    await expect(
      sendMessageUseCase(deps, { actor: ana, childId: 'ana', requestKey: 'k1', content: { kind: 'quick', quickId: 'need-help' } }),
    ).rejects.toMatchObject({ code: 'message.quick-is-help' });
    expect(deps.conversations.messages).toEqual([]);
  });

  it('CA-004-20: a Criança A não escreve na Conversa da Criança B, e nada é gravado', async () => {
    const deps = await chatDay();

    await expect(sendMessageUseCase(deps, { actor: bia, childId: 'ana', requestKey: 'k1', content: text('oi') })).rejects.toMatchObject({
      code: 'access.other-child',
    });
    expect(deps.conversations.messages).toEqual([]);
  });

  it('CA-004-21: Responsável de outra Família não escreve, e nada é gravado', async () => {
    const deps = await chatDay();

    await expect(sendMessageUseCase(deps, { actor: zeca, childId: 'ana', requestKey: 'k1', content: text('oi') })).rejects.toMatchObject({
      code: 'child.not-in-family',
    });
    await expect(
      sendMessageUseCase(deps, { actor: { ...zeca, familyId: 'f1' }, childId: 'ana', requestKey: 'k1', content: text('oi') }),
    ).rejects.toMatchObject({ code: 'family.guardian-not-found' });
    expect(deps.conversations.messages).toEqual([]);
  });

  it('CA-004-08: a mensagem guarda o nome do autor, que continua depois que ele sai da Família', async () => {
    const deps = await chatDay();
    await sendMessageUseCase(deps, { actor: dad, childId: 'ana', requestKey: 'k1', content: text('Boa noite') });
    const family = await deps.families.findById('f1');
    if (!family) throw new Error('família do cenário');
    await deps.families.save({ ...family, guardians: family.guardians.filter((guardian) => guardian.id !== 'dad') });

    const { messages } = await listMessagesUseCase(deps, { actor: mom, childId: 'ana' });

    expect(messages[0]).toMatchObject({ author: { id: 'dad', name: 'Pai' } });
  });
});
