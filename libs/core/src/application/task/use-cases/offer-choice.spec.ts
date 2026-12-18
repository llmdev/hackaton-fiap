import { anaWithTasks, taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { createTaskUseCase } from './create-task.ts';
import { listOccurrencesUseCase } from './list-occurrences.ts';
import { offerChoiceUseCase } from './offer-choice.ts';

const today = calendarDate('2026-12-17');
const offer = { familyId: 'f1', childId: 'ana', date: today, period: 'afternoon' as const, taskIds: ['id-1', 'id-2'] };

async function setup() {
  // id-1 e id-2: tarde; id-3: noite. id-4 é da Bia.
  const deps = await anaWithTasks([
    taskInput('Bicicleta', { period: 'afternoon' }),
    taskInput('Pular corda', { period: 'afternoon' }),
    taskInput('Jantar', { period: 'evening' }),
  ]);
  const bia = { kind: 'child', childId: 'bia' } as const;
  await createTaskUseCase(deps, { familyId: 'f1', target: bia, task: taskInput('Bola', { period: 'afternoon' }) });
  return deps;
}

describe('oferecer Escolha', () => {
  it('enquanto a criança não escolhe, nenhuma das Tarefas oferecidas vira Ocorrência', async () => {
    const deps = await setup();
    await offerChoiceUseCase(deps, offer);
    const day = await listOccurrencesUseCase(deps, { familyId: 'f1', childId: 'ana', from: today, to: today });
    expect(day.map((o) => o.taskId)).toEqual(['id-3']);
  });

  it('só aceita Tarefas da criança que acontecem naquele dia e período', async () => {
    const deps = await setup();
    for (const taskIds of [['id-1', 'id-3'], ['id-1', 'id-4'], ['id-1', 'nao-existe']]) {
      await expect(offerChoiceUseCase(deps, { ...offer, taskIds })).rejects.toMatchObject({
        code: 'choice.task-not-available',
      });
    }
    await expect(offerChoiceUseCase(deps, { ...offer, familyId: 'f2' })).rejects.toMatchObject({
      code: 'choice.task-not-available',
    });
  });

  it('recusa Escolha para um dia que já passou', async () => {
    const deps = await setup();
    await expect(offerChoiceUseCase(deps, { ...offer, date: calendarDate('2026-12-16') })).rejects.toMatchObject({
      code: 'choice.date-in-past',
    });
  });
});
