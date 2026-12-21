import { FixedChildAges } from '../../../adapters/in-memory/fixed-child-ages.ts';
import { InMemoryFocusBlockRepository } from '../../../adapters/in-memory/in-memory-focus-block-repository.ts';
import { inMemoryTaskPorts } from '../../../adapters/in-memory/in-memory-task-ports.ts';
import { ana, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { countFocusBlocksTodayUseCase, endFocusBlockUseCase, startFocusBlockUseCase } from './focus-blocks.ts';

const bia: Actor = { role: 'crianca', id: 'bia', familyId: 'f1' };
const otherMom: Actor = { role: 'responsavel', id: 'm2', familyId: 'f2' };

function focusPorts() {
  return { ...inMemoryTaskPorts(), focusBlocks: new InMemoryFocusBlockRepository(), childAges: new FixedChildAges({ ana: 8 }) };
}

describe('Sessão de foco', () => {
  it('a criança faz blocos e os Responsáveis veem o total do dia', async () => {
    const deps = focusPorts();
    for (let i = 0; i < 2; i += 1) {
      const block = await startFocusBlockUseCase(deps, { actor: ana, minutes: 10 });
      deps.clock.advanceMinutes(10);
      expect((await endFocusBlockUseCase(deps, { actor: ana, blockId: block.id })).status).toBe('done');
      deps.clock.advanceMinutes(5);
    }
    expect(await countFocusBlocksTodayUseCase(deps, { actor: ana, childId: 'ana' })).toBe(2);
    expect(await countFocusBlocksTodayUseCase(deps, { actor: mom, childId: 'ana' })).toBe(2);
  });

  it('CA-001-26: um bloco de 15 min interrompido aos 10 não conta', async () => {
    const deps = focusPorts();
    const block = await startFocusBlockUseCase(deps, { actor: ana, minutes: 15 });
    deps.clock.advanceMinutes(10);
    expect((await endFocusBlockUseCase(deps, { actor: ana, blockId: block.id })).status).toBe('interrupted');
    expect(await countFocusBlocksTodayUseCase(deps, { actor: mom, childId: 'ana' })).toBe(0);
  });

  it('CA-001-27: 3 blocos feitos ontem, depois da meia-noite a contagem volta a 0', async () => {
    const deps = focusPorts();
    for (let i = 0; i < 3; i += 1) {
      const block = await startFocusBlockUseCase(deps, { actor: ana, minutes: 5 });
      deps.clock.advanceMinutes(5);
      await endFocusBlockUseCase(deps, { actor: ana, blockId: block.id });
    }
    expect(await countFocusBlocksTodayUseCase(deps, { actor: ana, childId: 'ana' })).toBe(3);
    deps.clock.advanceMinutes(12 * 60);
    expect(await countFocusBlocksTodayUseCase(deps, { actor: ana, childId: 'ana' })).toBe(0);
  });

  it('começar um bloco termina o que ficou rodando; ele só conta se rodou inteiro', async () => {
    const deps = focusPorts();
    const left = await startFocusBlockUseCase(deps, { actor: ana, minutes: 5 });
    deps.clock.advanceMinutes(7);
    await startFocusBlockUseCase(deps, { actor: ana, minutes: 5 });
    expect((await deps.focusBlocks.findById(left.id))?.status).toBe('done');
    expect(await countFocusBlocksTodayUseCase(deps, { actor: ana, childId: 'ana' })).toBe(1);
  });

  it('recusa tamanho fora da idade, bloco de outra criança e quem não pode ver', async () => {
    const deps = focusPorts();
    await expect(startFocusBlockUseCase(deps, { actor: ana, minutes: 25 })).rejects.toMatchObject({ code: 'focus.block-size-invalid' });
    await expect(startFocusBlockUseCase(deps, { actor: mom, minutes: 10 })).rejects.toMatchObject({ code: 'access.child-only' });
    const block = await startFocusBlockUseCase(deps, { actor: ana, minutes: 10 });
    await expect(endFocusBlockUseCase(deps, { actor: bia, blockId: block.id })).rejects.toMatchObject({ code: 'focus.block-not-found' });
    await expect(endFocusBlockUseCase(deps, { actor: ana, blockId: 'nope' })).rejects.toMatchObject({ code: 'focus.block-not-found' });
    await expect(countFocusBlocksTodayUseCase(deps, { actor: bia, childId: 'ana' })).rejects.toMatchObject({ code: 'access.child-only' });
    await expect(countFocusBlocksTodayUseCase(deps, { actor: otherMom, childId: 'ana' })).rejects.toMatchObject({ code: 'access.other-family' });
  });
});
