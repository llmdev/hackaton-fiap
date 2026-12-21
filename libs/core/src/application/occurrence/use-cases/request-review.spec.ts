import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';
import { requestReviewUseCase } from './request-review.ts';

async function awaitingConfirmation() {
  const deps = await anaDay([taskInput('Arrumar o quarto', { confirmation: { kind: 'guardian' }, seeds: 6 })]);
  const occurrence = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
  return { deps, occurrenceId: occurrence.id };
}

describe('pedir revisão', () => {
  it('CA-001-07: o responsável pede revisão com comentário: volta para Pendente com o comentário e nenhuma semente é creditada nem retirada', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();

    const occurrence = await requestReviewUseCase(deps, { actor: mom, occurrenceId, comment: 'Faltou guardar os livros' });

    expect(occurrence).toMatchObject({ status: 'pending', reviewComment: 'Faltou guardar os livros', seedsCredited: false });
    expect(occurrence.history.at(-1)).toMatchObject({ kind: 'review-requested', by: mom, comment: 'Faltou guardar os livros' });
    expect(deps.seeds.credits).toEqual([]);
    expect(deps.seeds.balanceOf('ana')).toBe(0);
  });

  it('sem comentário é recusado e a Ocorrência continua aguardando confirmação', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();
    await expect(requestReviewUseCase(deps, { actor: mom, occurrenceId, comment: ' ' })).rejects.toMatchObject({
      code: 'occurrence.review-comment-required',
    });
    expect((await deps.occurrences.findById(occurrenceId))?.status).toBe('awaiting-confirmation');
  });

  it('a criança não pede revisão', async () => {
    const { deps, occurrenceId } = await awaitingConfirmation();
    await expect(requestReviewUseCase(deps, { actor: ana, occurrenceId, comment: 'oi' })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
  });
});
