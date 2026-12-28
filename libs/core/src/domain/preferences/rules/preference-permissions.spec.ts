import type { Actor } from '../../access/entities/actor.ts';
import { assertCanChangePreferences } from './preference-permissions.ts';

const ana: Actor = { role: 'responsavel', id: 'ana', familyId: 'silva' };
const lia: Actor = { role: 'crianca', id: 'lia', familyId: 'silva' };

describe('quem muda as preferências de uma Criança', () => {
  it('o Responsável da Família muda todas, inclusive "Entrar sem desenho"', () => {
    expect(() => assertCanChangePreferences(ana, 'silva', 'lia', ['fontSize', 'contrast', 'signInWithoutPattern'])).not.toThrow();
  });

  it('CA-002-08: Responsável de outra Família é recusado', () => {
    expect(() => assertCanChangePreferences(ana, 'souza', 'davi', ['palette'])).toThrow(expect.objectContaining({ code: 'access.other-family' }));
  });

  it('CA-002-12: a Criança muda a paleta e o som, mas não a fonte', () => {
    expect(() => assertCanChangePreferences(lia, 'silva', 'lia', ['palette', 'sound'])).not.toThrow();
    expect(() => assertCanChangePreferences(lia, 'silva', 'lia', ['fontSize'])).toThrow(
      expect.objectContaining({ code: 'access.child-preference-not-allowed' }),
    );
  });

  it('CA-002-07: a Criança não liga "Entrar sem desenho" nem mexe nas preferências de outra Criança', () => {
    expect(() => assertCanChangePreferences(lia, 'silva', 'lia', ['signInWithoutPattern'])).toThrow(
      expect.objectContaining({ code: 'access.child-preference-not-allowed' }),
    );
    expect(() => assertCanChangePreferences(lia, 'silva', 'theo', ['palette'])).toThrow(expect.objectContaining({ code: 'access.other-child' }));
  });
});
