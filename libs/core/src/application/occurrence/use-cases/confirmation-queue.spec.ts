import { InMemoryChildRepository } from '../../../adapters/in-memory/in-memory-child-repository.ts';
import { ana, anaDay as anaDayWithDirectory, dad, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { SKILL_LEVEL_THRESHOLDS } from '../../../domain/progress/rules/skill-mastery.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { reviseTask } from '../../../domain/task/entities/task.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';
import { CONFIRM_MANY_LIMIT, confirmManyOccurrencesUseCase, listConfirmationQueueUseCase } from './confirmation-queue.ts';
import { startOccurrenceUseCase } from './occurrence-progress.ts';
import { requestReviewUseCase } from './request-review.ts';

/** O dia da `ana` com o cadastro das Crianças da Família `f1` (Ana e Bia), de onde vem o apelido na fila. */
async function anaDay(...args: Parameters<typeof anaDayWithDirectory>) {
  const deps = await anaDayWithDirectory(...args);
  const children = new InMemoryChildRepository();
  const createdAt = new Date('2026-12-01T12:00:00-03:00');
  await children.save({ id: 'ana', familyId: 'f1', nickname: 'Ana', birthYear: 2018, avatarTone: 'manha', photoKey: null, createdAt });
  await children.save({ id: 'bia', familyId: 'f1', nickname: 'Bia', birthYear: 2020, avatarTone: 'tarde', photoKey: null, createdAt });
  return { ...deps, children };
}

const guardian = { confirmation: { kind: 'guardian' } } as const;
const otherFamily = { role: 'responsavel', id: 'x', familyId: 'f2' } as const;

describe('fila de confirmação', () => {
  it('CA-001-04: Tarefa "Por nível" no nível 3 concluída por criança em Muda entra na fila, com título, ícone, etapas e quando foi concluída', async () => {
    const deps = await anaDay([
      taskInput('Arrumar a cama', { confirmation: { kind: 'by-level', level: 3 }, seeds: 4, steps: ['Esticar o lençol', 'Ajeitar o travesseiro'] }),
    ]);
    deps.skillDays.givePoints('ana', 'home', SKILL_LEVEL_THRESHOLDS[2]);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    const queue = await listConfirmationQueueUseCase(deps, { actor: mom });

    expect(queue).toEqual([
      {
        occurrenceId: 'id-1@2026-12-17',
        childId: 'ana',
        childNickname: 'Ana',
        taskId: 'id-1',
        date: '2026-12-17',
        title: 'Arrumar a cama',
        icon: 'star',
        steps: ['Esticar o lençol', 'Ajeitar o travesseiro'],
        skill: 'home',
        seeds: 4,
        attempt: 1,
        submittedAt: deps.clock.now(),
      },
    ]);
  });

  it('CA-001-05: a mesma Tarefa concluída por criança em Arbusto fica Concluída e não entra na fila', async () => {
    const deps = await anaDay([taskInput('Arrumar a cama', { confirmation: { kind: 'by-level', level: 3 } })]);
    deps.skillDays.givePoints('ana', 'home', SKILL_LEVEL_THRESHOLDS[3]);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(await listConfirmationQueueUseCase(deps, { actor: mom })).toEqual([]);
  });

  it('CA-001-07: pedir revisão tira da fila; a nova conclusão volta para a fila num novo ciclo', async () => {
    const deps = await anaDay([taskInput('Arrumar o quarto', guardian)]);
    const { id } = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    await requestReviewUseCase(deps, { actor: dad, occurrenceId: id, comment: 'Faltou guardar os livros' });

    expect(await listConfirmationQueueUseCase(deps, { actor: mom })).toEqual([]);

    deps.clock.advanceMinutes(10);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    expect(await listConfirmationQueueUseCase(deps, { actor: mom })).toEqual([
      expect.objectContaining({ occurrenceId: id, attempt: 2, submittedAt: deps.clock.now() }),
    ]);
  });

  it('CA-001-22: com tempo mínimo não cumprido, "Terminei" é recusado e nada entra na fila', async () => {
    const deps = await anaDay([taskInput('Ler', { ...guardian, timing: { kind: 'guided', durationMinutes: 20, minimumTime: true } })]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(12);
    await expect(completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' })).rejects.toMatchObject({
      code: 'occurrence.minimum-time-not-reached',
    });

    expect(await listConfirmationQueueUseCase(deps, { actor: mom })).toEqual([]);
  });

  it('CA-001-23: sem tempo mínimo, concluir aos 12 minutos segue a forma de confirmação e entra na fila', async () => {
    const deps = await anaDay([taskInput('Ler', { ...guardian, timing: { kind: 'guided', durationMinutes: 20, minimumTime: false } })]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(12);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(await listConfirmationQueueUseCase(deps, { actor: mom })).toHaveLength(1);
  });

  it('mostra o que a Tarefa dizia no dia, da conclusão mais antiga para a mais recente', async () => {
    const deps = await anaDay([taskInput('Escovar os dentes', guardian), taskInput('Arrumar a mochila', guardian)]);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });
    deps.clock.advanceMinutes(5);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    const task = await deps.tasks.findById('id-2');
    if (!task) throw new Error('Tarefa do cenário não encontrada');
    await deps.tasks.save(reviseTask(task, { title: 'Mochila pronta' }, calendarDate('2026-12-17')));

    const queue = await listConfirmationQueueUseCase(deps, { actor: mom });

    expect(queue.map((item) => item.title)).toEqual(['Arrumar a mochila', 'Escovar os dentes']);
  });

  it('CA-002-08: a fila só tem Ocorrências da própria Família, e a Criança não vê a fila', async () => {
    const deps = await anaDay([taskInput('Arrumar o quarto', guardian)]);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(await listConfirmationQueueUseCase(deps, { actor: otherFamily })).toEqual([]);
    await expect(listConfirmationQueueUseCase(deps, { actor: ana })).rejects.toMatchObject({ code: 'access.child-not-allowed' });
  });
});

describe('confirmar em lote', () => {
  async function twoAwaiting() {
    const deps = await anaDay([taskInput('Escovar os dentes', { ...guardian, seeds: 2 }), taskInput('Arrumar a mochila', { ...guardian, seeds: 3 })]);
    const first = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    const second = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' });
    return { deps, ids: [first.id, second.id] };
  }

  it('confirma cada item, credita cada um uma vez e esvazia a fila', async () => {
    const { deps, ids } = await twoAwaiting();

    const results = await confirmManyOccurrencesUseCase(deps, { actor: mom, occurrenceIds: [...ids, ids[0] ?? ''] });

    expect(results.map(({ occurrenceId, outcome }) => ({ occurrenceId, outcome }))).toEqual([
      { occurrenceId: ids[0], outcome: 'confirmed' },
      { occurrenceId: ids[1], outcome: 'confirmed' },
    ]);
    expect(deps.seeds.balanceOf('ana')).toBe(5);
    expect(await listConfirmationQueueUseCase(deps, { actor: mom })).toEqual([]);
  });

  it('CA-001-06: dois responsáveis confirmam o mesmo lote ao mesmo tempo: as sementes são creditadas uma vez e o histórico registra uma confirmação', async () => {
    const { deps, ids } = await twoAwaiting();

    const [byMom, byDad] = await Promise.all([
      confirmManyOccurrencesUseCase(deps, { actor: mom, occurrenceIds: ids }),
      confirmManyOccurrencesUseCase(deps, { actor: dad, occurrenceIds: ids }),
    ]);

    expect([...byMom, ...byDad].every((result) => result.outcome === 'confirmed')).toBe(true);
    expect(deps.seeds.credits).toHaveLength(2);
    expect(deps.seeds.balanceOf('ana')).toBe(5);
    for (const id of ids) {
      const occurrence = await deps.occurrences.findById(id);
      expect(occurrence?.history.filter((event) => event.kind === 'confirmed')).toHaveLength(1);
    }
  });

  it('CA-001-09: concluída depois do horário, a confirmação em lote credita o mesmo valor da Tarefa', async () => {
    // O relógio do cenário está ao meio-dia; o horário da Tarefa acabou às 07:30.
    const deps = await anaDay([taskInput('Escovar os dentes', { ...guardian, schedule: { start: '07:00', end: '07:30' }, seeds: 5 })]);
    const { id } = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    await confirmManyOccurrencesUseCase(deps, { actor: mom, occurrenceIds: [id] });

    expect(deps.seeds.credits.map((credit) => credit.seeds)).toEqual([5]);
  });

  it('um item já decidido por outro Responsável é recusado sem impedir os outros', async () => {
    const { deps, ids } = await twoAwaiting();
    const [reviewed = '', awaiting = ''] = ids;
    await requestReviewUseCase(deps, { actor: dad, occurrenceId: reviewed, comment: 'Faltou o fio dental' });

    const results = await confirmManyOccurrencesUseCase(deps, { actor: mom, occurrenceIds: [reviewed, awaiting] });

    expect(results).toEqual([
      expect.objectContaining({ occurrenceId: reviewed, outcome: 'rejected', code: 'occurrence.already-decided' }),
      expect.objectContaining({ occurrenceId: awaiting, outcome: 'confirmed' }),
    ]);
    expect(deps.seeds.balanceOf('ana')).toBe(3);
  });

  it('CA-002-08: Ocorrência de outra Família é recusada como inexistente, sem crédito', async () => {
    const { deps, ids } = await twoAwaiting();

    const results = await confirmManyOccurrencesUseCase(deps, { actor: otherFamily, occurrenceIds: ids });

    expect(results.every((result) => result.outcome === 'rejected' && result.code === 'occurrence.not-found')).toBe(true);
    expect(deps.seeds.credits).toEqual([]);
  });

  it('a Criança não confirma, e o lote vai de 1 a 50 Ocorrências', async () => {
    const { deps, ids } = await twoAwaiting();
    await expect(confirmManyOccurrencesUseCase(deps, { actor: ana, occurrenceIds: ids })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    await expect(confirmManyOccurrencesUseCase(deps, { actor: mom, occurrenceIds: [] })).rejects.toMatchObject({
      code: 'occurrence.batch-size-invalid',
    });
    const tooMany = Array.from({ length: CONFIRM_MANY_LIMIT + 1 }, (_, index) => `o-${index}`);
    await expect(confirmManyOccurrencesUseCase(deps, { actor: mom, occurrenceIds: tooMany })).rejects.toMatchObject({
      code: 'occurrence.batch-size-invalid',
    });
    expect(deps.seeds.credits).toEqual([]);
  });
});
