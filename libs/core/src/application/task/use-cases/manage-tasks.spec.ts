import { childActor, guardianActor } from '../../../adapters/in-memory/family-scenario.ts';
import { inMemoryTaskPorts } from '../../../adapters/in-memory/in-memory-task-ports.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { currentDefinition } from '../../../domain/task/entities/task.ts';
import { listOccurrencesUseCase } from './list-occurrences.ts';
import {
  createFamilyTaskUseCase,
  deleteFamilyTaskUseCase,
  editFamilyTaskUseCase,
  findFamilyTaskUseCase,
  listChildTasksUseCase,
  offerFamilyChoiceUseCase,
} from './manage-tasks.ts';

const today = calendarDate('2026-12-17');
const tomorrow = calendarDate('2026-12-18');
const forAna = { kind: 'child', childId: 'ana' } as const;

function setup() {
  return { deps: inMemoryTaskPorts(), maria: guardianActor('maria', 'f1'), caioDad: guardianActor('pai-caio', 'f2') };
}

describe('gestão de Tarefas pelo Responsável', () => {
  it('cria, lista na ordem do dia, edita e exclui as Tarefas de uma Criança', async () => {
    const { deps, maria } = setup();
    const [jantar] = await createFamilyTaskUseCase(deps, maria, { target: forAna, task: taskInput('Jantar', { period: 'evening' }) });
    const [cama] = await createFamilyTaskUseCase(deps, maria, { target: forAna, task: taskInput('Arrumar a cama') });

    expect((await listChildTasksUseCase(deps, maria, 'ana')).map((task) => task.id)).toEqual([cama?.id, jantar?.id]);
    expect(await findFamilyTaskUseCase(deps, maria, cama?.id ?? '')).toEqual(cama);

    const edited = await editFamilyTaskUseCase(deps, maria, cama?.id ?? '', { seeds: 5 });
    expect(currentDefinition(edited)).toMatchObject({ seeds: 5, effectiveFrom: tomorrow });

    await deleteFamilyTaskUseCase(deps, maria, jantar?.id ?? '');
    expect((await listChildTasksUseCase(deps, maria, 'ana')).map((task) => task.id)).toEqual([cama?.id]);
  });

  it('CA-001-03: "para todas as crianças" cria uma Tarefa independente por Criança', async () => {
    const { deps, maria } = setup();
    const created = await createFamilyTaskUseCase(deps, maria, { target: { kind: 'all-children' }, task: taskInput('Escovar os dentes') });
    expect(created.map((task) => task.childId)).toEqual(['ana', 'bia']);
    await editFamilyTaskUseCase(deps, maria, created[0]?.id ?? '', { title: 'Escovar bem os dentes' });
    const [bia] = await listChildTasksUseCase(deps, maria, 'bia');
    expect(bia && currentDefinition(bia).title).toBe('Escovar os dentes');
  });

  it('CA-001-02: a edição muda só as Ocorrências a partir de amanhã', async () => {
    const { deps, maria } = setup();
    const [task] = await createFamilyTaskUseCase(deps, maria, { target: forAna, task: taskInput('Ler', { seeds: 2 }) });
    await editFamilyTaskUseCase(deps, maria, task?.id ?? '', { seeds: 4 });
    const days = await listOccurrencesUseCase(deps, { familyId: 'f1', childId: 'ana', from: today, to: tomorrow });
    expect(days.map((day) => day.definition.seeds)).toEqual([2, 4]);
  });

  it('CA-001-20: recusa horário com "a criança pode mudar a ordem"', async () => {
    const { deps, maria } = setup();
    const scheduled = taskInput('Escola', { schedule: { start: '07:00', end: '12:00' }, childCanReorder: true });
    await expect(createFamilyTaskUseCase(deps, maria, { target: forAna, task: scheduled })).rejects.toMatchObject({
      code: 'task.reorder-with-schedule',
    });
  });

  it('CA-001-19: oferece uma Escolha entre Tarefas da Criança no mesmo dia e período', async () => {
    const { deps, maria } = setup();
    const afternoon = { target: forAna, task: taskInput('Bicicleta', { period: 'afternoon' }) } as const;
    const [bike] = await createFamilyTaskUseCase(deps, maria, afternoon);
    const [rope] = await createFamilyTaskUseCase(deps, maria, { ...afternoon, task: taskInput('Pular corda', { period: 'afternoon' }) });
    const choice = await offerFamilyChoiceUseCase(deps, maria, {
      childId: 'ana',
      date: today,
      period: 'afternoon',
      taskIds: [bike?.id ?? '', rope?.id ?? ''],
    });
    expect(choice).toMatchObject({ childId: 'ana', chosenTaskId: null });
  });

  it('CA-002-07: a sessão de Criança não cria, edita, exclui Tarefa nem oferece Escolha', async () => {
    const { deps, maria } = setup();
    const [task] = await createFamilyTaskUseCase(deps, maria, { target: forAna, task: taskInput('Ler') });
    const kid = childActor('f1');
    const refused = { code: 'access.child-not-allowed' };
    await expect(createFamilyTaskUseCase(deps, kid, { target: forAna, task: taskInput('Videogame') })).rejects.toMatchObject(refused);
    await expect(editFamilyTaskUseCase(deps, kid, task?.id ?? '', { seeds: 10 })).rejects.toMatchObject(refused);
    await expect(deleteFamilyTaskUseCase(deps, kid, task?.id ?? '')).rejects.toMatchObject(refused);
    await expect(
      offerFamilyChoiceUseCase(deps, kid, { childId: 'ana', date: today, period: 'morning', taskIds: [task?.id ?? '', 'x'] }),
    ).rejects.toMatchObject(refused);
    await expect(listChildTasksUseCase(deps, kid, 'ana')).rejects.toMatchObject(refused);
  });

  it('CA-002-08: o Responsável de outra Família não lista, vê, edita nem exclui a Tarefa', async () => {
    const { deps, maria, caioDad } = setup();
    const [task] = await createFamilyTaskUseCase(deps, maria, { target: forAna, task: taskInput('Ler') });
    const id = task?.id ?? '';
    await expect(listChildTasksUseCase(deps, caioDad, 'ana')).rejects.toMatchObject({ code: 'task.child-not-in-family' });
    await expect(findFamilyTaskUseCase(deps, caioDad, id)).rejects.toMatchObject({ code: 'task.not-found' });
    await expect(editFamilyTaskUseCase(deps, caioDad, id, { seeds: 1 })).rejects.toMatchObject({ code: 'task.not-found' });
    await expect(deleteFamilyTaskUseCase(deps, caioDad, id)).rejects.toMatchObject({ code: 'task.not-found' });
    await expect(createFamilyTaskUseCase(deps, caioDad, { target: forAna, task: taskInput('Ler') })).rejects.toMatchObject({
      code: 'task.child-not-in-family',
    });
  });
});
