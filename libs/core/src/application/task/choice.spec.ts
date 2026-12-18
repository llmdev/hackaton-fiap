import { calendarDate } from '../../domain/shared/calendar-date.ts';
import type { TaskInput } from '../../domain/task/task.ts';
import { FixedClock, InMemoryChoiceRepository, InMemoryTaskRepository, SequentialIds, StaticChildDirectory } from '../testing/fakes.ts';
import { chooseOfferedTask } from './choose-offered-task.ts';
import { createTask } from './create-task.ts';
import { listOccurrences } from './list-occurrences.ts';
import { offerChoice } from './offer-choice.ts';

const today = calendarDate('2026-12-17');
const afternoon = (title: string, overrides: Partial<TaskInput> = {}): TaskInput => ({
  title,
  icon: 'star',
  skill: 'movement',
  recurrence: { kind: 'daily' },
  period: 'afternoon',
  seeds: 2,
  ...overrides,
});

async function setup() {
  const deps = {
    tasks: new InMemoryTaskRepository(),
    choices: new InMemoryChoiceRepository(),
    children: new StaticChildDirectory({ f1: ['ana', 'bia'] }),
    ids: new SequentialIds('id'),
    clock: new FixedClock(new Date('2026-12-17T08:00:00-03:00')),
  };
  const ana = { kind: 'child', childId: 'ana' } as const;
  for (const title of ['Bicicleta', 'Pular corda', 'Dançar']) {
    await createTask(deps, { familyId: 'f1', target: ana, task: afternoon(title) });
  }
  // id4: Tarefa de outro período; id5: da Bia.
  await createTask(deps, { familyId: 'f1', target: ana, task: afternoon('Jantar', { period: 'evening' }) });
  await createTask(deps, { familyId: 'f1', target: { kind: 'child', childId: 'bia' }, task: afternoon('Bola') });
  return deps;
}

const offer = { familyId: 'f1', childId: 'ana', date: today, period: 'afternoon' as const, taskIds: ['id1', 'id2', 'id3'] };

describe('Escolha', () => {
  it('CA-001-19: com 3 Tarefas na Escolha, só a escolhida vira Ocorrência no dia e as outras não aparecem como Não realizadas', async () => {
    const deps = await setup();
    const choice = await offerChoice(deps, offer);

    await chooseOfferedTask(deps, { childId: 'ana', choiceId: choice.id, taskId: 'id2' });

    const day = await listOccurrences(deps, { familyId: 'f1', childId: 'ana', from: today, to: today });
    const afternoonTasks = day.filter((o) => o.definition.period === 'afternoon').map((o) => o.taskId);
    expect(afternoonTasks).toEqual(['id2']);
    // As outras não existem no dia, então não há o que virar Não realizada.
    expect(day.some((o) => o.taskId === 'id1' || o.taskId === 'id3')).toBe(false);
    // No dia seguinte, sem Escolha, as três voltam a acontecer normalmente.
    const tomorrow = calendarDate('2026-12-18');
    const next = await listOccurrences(deps, { familyId: 'f1', childId: 'ana', from: tomorrow, to: tomorrow });
    expect(next.filter((o) => o.definition.period === 'afternoon')).toHaveLength(3);
  });

  it('enquanto a criança não escolhe, nenhuma das Tarefas oferecidas vira Ocorrência', async () => {
    const deps = await setup();
    await offerChoice(deps, offer);
    const day = await listOccurrences(deps, { familyId: 'f1', childId: 'ana', from: today, to: today });
    expect(day.map((o) => o.taskId)).toEqual(['id4']);
  });

  it('só aceita Tarefas da criança que acontecem naquele dia e período, e data a partir de hoje', async () => {
    const deps = await setup();
    for (const taskIds of [['id1', 'id4'], ['id1', 'id5'], ['id1', 'nao-existe']]) {
      await expect(offerChoice(deps, { ...offer, taskIds })).rejects.toMatchObject({ code: 'choice.task-not-available' });
    }
    await expect(offerChoice(deps, { ...offer, familyId: 'f2' })).rejects.toMatchObject({
      code: 'choice.task-not-available',
    });
    await expect(offerChoice(deps, { ...offer, date: calendarDate('2026-12-16') })).rejects.toMatchObject({
      code: 'choice.date-in-past',
    });
  });

  it('outra criança não faz a escolha', async () => {
    const deps = await setup();
    const choice = await offerChoice(deps, offer);
    await expect(chooseOfferedTask(deps, { childId: 'bia', choiceId: choice.id, taskId: 'id1' })).rejects.toMatchObject({
      code: 'choice.not-found',
    });
    await expect(chooseOfferedTask(deps, { childId: 'ana', choiceId: 'x', taskId: 'id1' })).rejects.toMatchObject({
      code: 'choice.not-found',
    });
  });
});
