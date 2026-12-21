import { ana, anaDay, dad, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';
import { confirmOccurrenceUseCase } from './confirm-occurrence.ts';
import { startOccurrenceUseCase } from './occurrence-progress.ts';
import { requestReviewUseCase } from './request-review.ts';

async function awaitingConfirmation() {
  const deps = await anaDay([taskInput('Arrumar a mochila', { confirmation: { kind: 'guardian' }, seeds: 3 })]);
  const occurrence = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
  return { deps, occurrenceId: occurrence.id };
}

describe('confirmar Ocorrência', () => {
  it('CA-001-06: dois responsáveis confirmam ao mesmo tempo: as sementes são creditadas uma vez e o histórico registra uma confirmação', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();

    const [first, second] = await Promise.all([
      confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId }),
      confirmOccurrenceUseCase(deps, { actor: dad, occurrenceId }),
    ]);

    expect(first.status).toBe('confirmed');
    expect(second).toEqual(first);
    expect(deps.seeds.credits).toHaveLength(1);
    expect(deps.seeds.balanceOf('ana')).toBe(3);
    const confirmations = first.history.filter((event) => event.kind === 'confirmed');
    expect(confirmations).toEqual([{ kind: 'confirmed', at: deps.clock.now(), by: mom }]);
  });

  it('confirmar de novo depois, já confirmada, não credita outra vez', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();
    await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId });
    await confirmOccurrenceUseCase(deps, { actor: dad, occurrenceId });
    expect(deps.seeds.credits).toHaveLength(1);
  });

  it('confirmar e pedir revisão ao mesmo tempo: só a primeira decisão vale', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();

    await Promise.all([
      confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId }),
      requestReviewUseCase(deps, { actor: dad, occurrenceId, comment: 'Faltou o estojo' }),
    ]);

    const occurrence = await deps.occurrences.findById(occurrenceId);
    expect(occurrence?.status).toBe('confirmed');
    expect(occurrence?.history.some((event) => event.kind === 'review-requested')).toBe(false);
  });

  it('depois de uma revisão, a nova conclusão pode ser confirmada e credita uma vez', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();
    await requestReviewUseCase(deps, { actor: dad, occurrenceId, comment: 'Faltou o estojo' });
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    const confirmed = await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId });

    expect(confirmed.status).toBe('confirmed');
    expect(deps.seeds.credits).toHaveLength(1);
  });

  it('a criança não confirma, e Ocorrência de outra família é tratada como inexistente', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();
    await expect(confirmOccurrenceUseCase(deps, { actor: ana, occurrenceId })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    const otherFamily = { role: 'responsavel', id: 'x', familyId: 'f2' } as const;
    await expect(confirmOccurrenceUseCase(deps, { actor: otherFamily, occurrenceId })).rejects.toMatchObject({
      code: 'occurrence.not-found',
    });
    expect(deps.seeds.credits).toHaveLength(0);
  });

  it('confirmar o que não aguarda confirmação é recusado e permite tentar de novo depois', async () => {
    const deps = await anaDay([taskInput('Ler', { confirmation: { kind: 'guardian' } })]);
    const started = await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    await expect(confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: started.id })).rejects.toMatchObject({
      code: 'occurrence.not-awaiting-confirmation',
    });
    // A tentativa recusada não "gasta" a chave de idempotência do ciclo.
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    expect((await confirmOccurrenceUseCase(deps, { actor: mom, occurrenceId: started.id })).status).toBe('confirmed');
  });
});
