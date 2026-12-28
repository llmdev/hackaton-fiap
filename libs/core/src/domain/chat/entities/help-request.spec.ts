import { OCCURRENCE_STATUSES } from '../../occurrence/entities/occurrence.ts';
import { assertCanAskHelpOn, helpStepOf, openHelpRequest, resolveHelpRequest } from './help-request.ts';

const at = new Date('2026-12-17T12:00:00-03:00');
const context = { occurrenceId: 'id-1@2026-12-17', taskId: 'id-1', taskTitle: 'Lição de casa', step: null };

describe('Pedido de ajuda', () => {
  it('CA-004-13: aceito em Pendente, Em andamento e Pausada; recusado nos outros estados', () => {
    const accepted = OCCURRENCE_STATUSES.filter((status) => {
      try {
        assertCanAskHelpOn(status);
        return true;
      } catch (error) {
        expect(error).toMatchObject({ code: 'help.occurrence-closed' });
        return false;
      }
    });

    expect(accepted).toEqual(['pending', 'in-progress', 'paused']);
  });

  it('CA-004-09: a etapa que estava na tela leva número, total e descrição', () => {
    expect(helpStepOf(['Abrir o caderno', 'Ler o exercício', 'Resolver', 'Conferir'], 2)).toEqual({
      number: 2,
      total: 4,
      description: 'Ler o exercício',
    });
    expect(helpStepOf(['Abrir o caderno'], null)).toBeNull();
  });

  it('etapa fora da Tarefa é recusada', () => {
    for (const step of [0, 3, 1.5]) {
      expect(() => helpStepOf(['a', 'b'], step)).toThrow(expect.objectContaining({ code: 'help.step-invalid' }));
    }
  });

  it('nasce aberto e resolver fecha com quem resolveu; resolver de novo não muda nada', () => {
    const open = openHelpRequest({ id: 'h1', familyId: 'f1', childId: 'ana', occurrence: context, at });
    expect(open).toMatchObject({ status: 'open', askedAt: at, resolvedAt: null, resolvedBy: null });

    const later = new Date(at.getTime() + 60_000);
    const resolved = resolveHelpRequest(open, { id: 'mom', name: 'Mãe' }, later);
    expect(resolved).toMatchObject({ status: 'resolved', resolvedAt: later, resolvedBy: { id: 'mom', name: 'Mãe' } });
    expect(resolveHelpRequest(resolved, { id: 'dad', name: 'Pai' }, new Date())).toBe(resolved);
  });
});
