import { DomainError } from '../../shared/domain-error.ts';
import { findQuickMessage, quickMessagesFor } from './quick-messages.ts';

describe('Mensagens rápidas', () => {
  it('a Criança tem a lista fixa da spec, na ordem dos botões', () => {
    expect(quickMessagesFor('crianca').map((quick) => quick.text)).toEqual(['Preciso de ajuda', 'Terminei!', 'Já vou', 'Obrigado!']);
  });

  it('o Responsável tem a lista fixa da spec, na ordem dos chips', () => {
    expect(quickMessagesFor('responsavel').map((quick) => quick.text)).toEqual([
      'Já vou aí',
      'Pode sim!',
      'Agora não, depois a gente vê',
      'Muito bem!',
    ]);
  });

  it('"Terminei!" é só texto', () => {
    expect(findQuickMessage('crianca', 'done')).toEqual({ id: 'done', text: 'Terminei!' });
  });

  it('"Preciso de ajuda" não vira mensagem: é um Pedido de ajuda', () => {
    expect(() => findQuickMessage('crianca', 'need-help')).toThrow(expect.objectContaining({ code: 'message.quick-is-help' }));
  });

  it('cada um só usa a própria lista', () => {
    expect(() => findQuickMessage('responsavel', 'thanks')).toThrow(DomainError);
    expect(() => findQuickMessage('crianca', 'well-done')).toThrow(expect.objectContaining({ code: 'message.quick-unknown' }));
  });
});
