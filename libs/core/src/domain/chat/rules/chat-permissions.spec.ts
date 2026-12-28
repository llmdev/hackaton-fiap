import type { Actor } from '../../access/entities/actor.ts';
import { assertCanAskHelp, assertCanResolveHelp, assertCanUseConversation } from './chat-permissions.ts';

const ana: Actor = { role: 'crianca', id: 'ana', familyId: 'f1' };
const mom: Actor = { role: 'responsavel', id: 'mom', familyId: 'f1' };
const otherGuardian: Actor = { role: 'responsavel', id: 'zeca', familyId: 'f2' };

describe('permissões da Conversa', () => {
  it('a Criança usa a própria Conversa e o Responsável a de qualquer Criança da Família', () => {
    expect(() => assertCanUseConversation(ana, { familyId: 'f1', childId: 'ana' })).not.toThrow();
    expect(() => assertCanUseConversation(mom, { familyId: 'f1', childId: 'bia' })).not.toThrow();
  });

  it('CA-004-20: a Criança A não usa a Conversa da Criança B', () => {
    expect(() => assertCanUseConversation(ana, { familyId: 'f1', childId: 'bia' })).toThrow(
      expect.objectContaining({ code: 'access.other-child' }),
    );
  });

  it('CA-004-21: Responsável de outra Família não usa a Conversa nem resolve pedido', () => {
    expect(() => assertCanUseConversation(otherGuardian, { familyId: 'f1', childId: 'ana' })).toThrow(
      expect.objectContaining({ code: 'access.other-family' }),
    );
    expect(() => assertCanResolveHelp(otherGuardian, { familyId: 'f1' })).toThrow(expect.objectContaining({ code: 'access.other-family' }));
  });

  it('CA-004-15: a Criança não resolve pedidos de ajuda; o Responsável da Família resolve', () => {
    expect(() => assertCanResolveHelp(ana, { familyId: 'f1' })).toThrow(expect.objectContaining({ code: 'access.child-not-allowed' }));
    expect(() => assertCanResolveHelp(mom, { familyId: 'f1' })).not.toThrow();
  });

  it('só a Criança pede ajuda', () => {
    expect(() => assertCanAskHelp(ana)).not.toThrow();
    expect(() => assertCanAskHelp(mom)).toThrow(expect.objectContaining({ code: 'access.child-only' }));
  });
});
