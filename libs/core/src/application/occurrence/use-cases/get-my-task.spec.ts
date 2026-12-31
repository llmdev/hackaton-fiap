import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { getMyTaskUseCase } from './get-my-task.ts';
import { extendFocusUseCase, pauseOccurrenceUseCase, startOccurrenceUseCase } from './occurrence-progress.ts';

const MINUTE_MS = 60 * 1000;
const bia: Actor = { role: 'crianca', id: 'bia', familyId: 'f1' };
const otherKid: Actor = { role: 'crianca', id: 'ana', familyId: 'f2' };

const guided = (minimumTime = false) =>
  taskInput('Ler', {
    steps: ['Pegar o livro', 'Ler 3 páginas', 'Guardar o livro'],
    timing: { kind: 'guided', durationMinutes: 20, minimumTime },
    confirmation: { kind: 'autonomous' },
  });

describe('abrir a tarefa guiada', () => {
  it('sem nada acontecido, devolve a Ocorrência prevista com as etapas e o relógio parado, sem gravar', async () => {
    const deps = await anaDay([guided()]);

    const view = await getMyTaskUseCase(deps, ana, 'id-1');

    expect(view.occurrence).toMatchObject({ id: 'id-1@2026-12-17', status: 'pending', date: '2026-12-17' });
    expect(view.title).toBe('Ler');
    expect(view.steps).toEqual(['Pegar o livro', 'Ler 3 páginas', 'Guardar o livro']);
    expect(view.clock).toEqual({
      kind: 'guided',
      totalMs: 20 * MINUTE_MS,
      elapsedMs: 0,
      remainingMs: 20 * MINUTE_MS,
      running: false,
      finished: false,
    });
    expect(view.serverNow).toEqual(deps.clock.now());
    expect(await deps.occurrences.findById('id-1@2026-12-17')).toBeNull();
  });

  it('com a tarefa em andamento, o relógio vem do servidor e conta o "mais tempo"', async () => {
    const deps = await anaDay([guided()]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(20);
    await extendFocusUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(2);

    const view = await getMyTaskUseCase(deps, ana, 'id-1');

    expect(view.occurrence.status).toBe('in-progress');
    expect(view.clock).toMatchObject({ totalMs: 25 * MINUTE_MS, elapsedMs: 22 * MINUTE_MS, running: true, finished: false });
  });

  it('CA-001-24: pausada aos 8 minutos, sair do Modo Foco e voltar no mesmo dia mostra o relógio nos 8 minutos', async () => {
    const deps = await anaDay([guided()]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(8);
    await pauseOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(45);

    const view = await getMyTaskUseCase(deps, ana, 'id-1');

    expect(view.occurrence.status).toBe('paused');
    expect(view.clock).toMatchObject({ elapsedMs: 8 * MINUTE_MS, remainingMs: 12 * MINUTE_MS, running: false });
  });

  it('CA-001-22: com tempo mínimo e 12 minutos em foco, a tela sabe quanto falta', async () => {
    const deps = await anaDay([guided(true)]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(12);

    const view = await getMyTaskUseCase(deps, ana, 'id-1');

    expect(view.clock?.remainingMs).toBe(8 * MINUTE_MS);
  });

  it('CA-001-25: com tempo máximo de 60 minutos, quando o tempo acaba o relógio avisa que terminou', async () => {
    const deps = await anaDay([taskInput('Videogame', { timing: { kind: 'max', limitMinutes: 60 } })]);
    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(60);

    const view = await getMyTaskUseCase(deps, ana, 'id-1');

    expect(view.clock).toMatchObject({ kind: 'max', finished: true, remainingMs: 0 });
  });

  it('uma Tarefa sem tempo não tem relógio', async () => {
    const deps = await anaDay([taskInput('Arrumar a cama')]);
    expect((await getMyTaskUseCase(deps, ana, 'id-1')).clock).toBeNull();
  });

  it('CA-002-13: às 23h50 em São Paulo, vale a Ocorrência do dia de São Paulo', async () => {
    const deps = await anaDay([guided()]);
    deps.clock.advanceMinutes(11 * 60 + 50);

    const view = await getMyTaskUseCase(deps, ana, 'id-1');

    expect(deps.clock.now().toISOString()).toBe('2026-12-18T02:50:00.000Z');
    expect(view.occurrence.date).toBe('2026-12-17');
  });

  it('recusa quem não é a criança da Tarefa e Tarefa que não acontece hoje', async () => {
    const deps = await anaDay([guided(), taskInput('Natação', { recurrence: { kind: 'weekly', weekdays: [1] } })]);

    await expect(getMyTaskUseCase(deps, mom, 'id-1')).rejects.toMatchObject({ code: 'access.child-only' });
    await expect(getMyTaskUseCase(deps, bia, 'id-1')).rejects.toMatchObject({ code: 'occurrence.not-found' });
    await expect(getMyTaskUseCase(deps, otherKid, 'id-1')).rejects.toMatchObject({ code: 'occurrence.not-found' });
    await expect(getMyTaskUseCase(deps, ana, 'nope')).rejects.toMatchObject({ code: 'occurrence.not-found' });
    await expect(getMyTaskUseCase(deps, ana, 'id-2')).rejects.toMatchObject({ code: 'occurrence.not-found' });
  });
});
