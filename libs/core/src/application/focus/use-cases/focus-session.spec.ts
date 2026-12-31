import { FixedChildAges } from '../../../adapters/in-memory/fixed-child-ages.ts';
import { InMemoryFocusBlockRepository } from '../../../adapters/in-memory/in-memory-focus-block-repository.ts';
import { inMemoryTaskPorts } from '../../../adapters/in-memory/in-memory-task-ports.ts';
import { ana, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { GUIDED_BREAK_MINUTES } from '../../../domain/focus/entities/focus-block.ts';
import { endFocusBlockUseCase, startFocusBlockUseCase } from './focus-blocks.ts';
import { getMyFocusSessionUseCase } from './focus-session.ts';

const caio: Actor = { role: 'crianca', id: 'caio', familyId: 'f2' };

function focusPorts(now?: Date) {
  return {
    ...inMemoryTaskPorts(now),
    focusBlocks: new InMemoryFocusBlockRepository(),
    childAges: new FixedChildAges({ ana: 8, caio: 12 }),
  };
}

describe('abrir a Sessão de foco', () => {
  it('mostra os tamanhos da idade, nenhum bloco feito, nada rodando e a pausa guiada', async () => {
    const deps = focusPorts();

    const session = await getMyFocusSessionUseCase(deps, ana);

    expect(session).toEqual({ options: [5, 10, 15], doneToday: 0, running: null, breakMinutes: GUIDED_BREAK_MINUTES, serverNow: deps.clock.now() });
    expect((await getMyFocusSessionUseCase(deps, caio)).options).toEqual([10, 15, 25]);
  });

  it('a criança que saiu no meio de um bloco volta e vê o bloco em andamento', async () => {
    const deps = focusPorts();
    const block = await startFocusBlockUseCase(deps, { actor: ana, minutes: 10 });
    deps.clock.advanceMinutes(4);

    const session = await getMyFocusSessionUseCase(deps, ana);

    expect(session.running).toMatchObject({ id: block.id, minutes: 10, status: 'running' });
    expect(session.serverNow.getTime() - block.startedAt.getTime()).toBe(4 * 60 * 1000);
    expect(await getMyFocusSessionUseCase(deps, caio)).toMatchObject({ running: null, doneToday: 0 });
  });

  it('CA-001-26: um bloco de 15 minutos interrompido aos 10 não conta nos blocos do dia', async () => {
    const deps = focusPorts();
    const done = await startFocusBlockUseCase(deps, { actor: ana, minutes: 5 });
    deps.clock.advanceMinutes(5);
    await endFocusBlockUseCase(deps, { actor: ana, blockId: done.id });
    const cut = await startFocusBlockUseCase(deps, { actor: ana, minutes: 15 });
    deps.clock.advanceMinutes(10);
    await endFocusBlockUseCase(deps, { actor: ana, blockId: cut.id });

    expect(await getMyFocusSessionUseCase(deps, ana)).toMatchObject({ doneToday: 1, running: null });
  });

  it('CA-001-27 e CA-002-13: blocos feitos até 23h50 contam no dia; depois da meia-noite de São Paulo voltam a 0', async () => {
    const deps = focusPorts(new Date('2026-12-17T23:20:00-03:00'));
    for (let i = 0; i < 3; i += 1) {
      const block = await startFocusBlockUseCase(deps, { actor: ana, minutes: 10 });
      deps.clock.advanceMinutes(10);
      await endFocusBlockUseCase(deps, { actor: ana, blockId: block.id });
    }
    expect(deps.clock.now().toISOString()).toBe('2026-12-18T02:50:00.000Z');
    expect((await getMyFocusSessionUseCase(deps, ana)).doneToday).toBe(3);

    deps.clock.advanceMinutes(10);
    expect((await getMyFocusSessionUseCase(deps, ana)).doneToday).toBe(0);
  });

  it('só a criança abre a própria Sessão de foco', async () => {
    const deps = focusPorts();
    await expect(getMyFocusSessionUseCase(deps, mom)).rejects.toMatchObject({ code: 'access.child-only' });
  });
});
