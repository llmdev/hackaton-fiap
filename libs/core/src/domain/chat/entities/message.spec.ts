import { DomainError } from '../../shared/domain-error.ts';
import {
  compareMessageCursors,
  createQuickMessage,
  createSystemMessage,
  createTextMessage,
  describeSystemEvent,
  type MessageAuthor,
  validMessageText,
} from './message.ts';
import { findQuickMessage } from './quick-messages.ts';

const mom: MessageAuthor = { role: 'responsavel', id: 'mom', name: 'Mãe' };
const at = new Date('2026-12-17T12:00:00-03:00');
const base = { id: 'm1', familyId: 'f1', childId: 'ana', author: mom, requestKey: 'k1', at };

function codeOf(action: () => unknown): string | undefined {
  try {
    action();
  } catch (error) {
    if (error instanceof DomainError) return error.code;
    throw error;
  }
  return undefined;
}

describe('Mensagem', () => {
  it('CA-004-03: mensagem vazia, só com espaços ou com 501 caracteres é recusada com code estável', () => {
    expect(codeOf(() => validMessageText(''))).toBe('message.text-invalid');
    expect(codeOf(() => validMessageText('   \n '))).toBe('message.text-invalid');
    expect(codeOf(() => validMessageText('a'.repeat(501)))).toBe('message.text-invalid');
  });

  it('aceita de 1 a 500 caracteres sem contar os espaços das pontas, que saem', () => {
    expect(validMessageText('  oi  ')).toBe('oi');
    expect(validMessageText(` ${'a'.repeat(500)} `)).toHaveLength(500);
  });

  it('mensagem de texto guarda autor, texto e instante', () => {
    expect(createTextMessage({ ...base, text: ' Já chego ' })).toEqual({ kind: 'text', ...base, text: 'Já chego' });
  });

  it('envio sem chave de idempotência é recusado', () => {
    expect(codeOf(() => createTextMessage({ ...base, requestKey: ' ', text: 'oi' }))).toBe('message.request-key-required');
  });

  it('mensagem rápida leva o texto da lista fixa', () => {
    const message = createQuickMessage({ ...base, quick: findQuickMessage('responsavel', 'well-done') });
    expect(message).toMatchObject({ kind: 'quick', quickId: 'well-done', text: 'Muito bem!' });
  });

  it('mensagem de sistema do pedido de ajuda: o Responsável lê Tarefa e etapa; a Criança lê "Você pediu ajuda"', () => {
    const event = { kind: 'help-asked', helpRequestId: 'h1', childName: 'Ana', taskTitle: 'Lição de casa', step: { number: 2, total: 4 } } as const;

    expect(describeSystemEvent(event, 'responsavel')).toBe('Ana pediu ajuda em Lição de casa, etapa 2 de 4');
    expect(describeSystemEvent(event, 'crianca')).toBe('Você pediu ajuda em Lição de casa');
    expect(describeSystemEvent({ ...event, taskTitle: null, step: null }, 'responsavel')).toBe('Ana pediu ajuda');
    expect(createSystemMessage({ id: 's1', familyId: 'f1', childId: 'ana', event, at })).toMatchObject({
      kind: 'system',
      text: 'Ana pediu ajuda em Lição de casa, etapa 2 de 4',
    });
  });

  it('mensagem de sistema do pedido resolvido leva o nome de quem resolveu', () => {
    expect(describeSystemEvent({ kind: 'help-resolved', helpRequestId: 'h1', resolverName: 'Pai' }, 'crianca')).toBe(
      'Pedido de ajuda resolvido por Pai',
    );
  });

  it('ordem cronológica pelo instante e, no empate, pelo id', () => {
    const later = new Date(at.getTime() + 1000);
    expect(compareMessageCursors({ at, id: 'b' }, { at: later, id: 'a' })).toBeLessThan(0);
    expect(compareMessageCursors({ at, id: 'b' }, { at, id: 'a' })).toBeGreaterThan(0);
    expect(compareMessageCursors({ at, id: 'a' }, { at: new Date(at), id: 'a' })).toBe(0);
  });
});
