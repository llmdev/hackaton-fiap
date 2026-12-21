import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';
import { pauseOccurrenceUseCase, resumeOccurrenceUseCase, startOccurrenceUseCase } from './occurrence-progress.ts';

describe('começar, pausar e retomar', () => {
  it('a criança começa, pausa, retoma e conclui a Ocorrência de hoje', async () => {
    const deps = await anaDay([taskInput('Lição de casa', { skill: 'studies', confirmation: { kind: 'autonomous' } })]);
    const command = { actor: ana, taskId: 'id-1' };

    expect((await startOccurrenceUseCase(deps, command)).status).toBe('in-progress');
    expect((await pauseOccurrenceUseCase(deps, command)).status).toBe('paused');
    expect((await pauseOccurrenceUseCase(deps, command)).status).toBe('paused');
    expect((await resumeOccurrenceUseCase(deps, command)).status).toBe('in-progress');
    const done = await completeOccurrenceUseCase(deps, command);

    expect(done.status).toBe('completed');
    expect(done.history.map((event) => event.kind)).toEqual(['started', 'paused', 'resumed', 'completed']);
    expect(done.date).toBe('2026-12-17');
  });

  it('só a criança mexe no próprio dia', async () => {
    const deps = await anaDay([taskInput('Lição de casa')]);
    await expect(startOccurrenceUseCase(deps, { actor: mom, taskId: 'id-1' })).rejects.toMatchObject({ code: 'access.child-only' });
  });
});
