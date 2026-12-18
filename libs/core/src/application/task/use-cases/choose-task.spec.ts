import { anaWithTasks, taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { chooseTaskUseCase } from './choose-task.ts';
import { listOccurrencesUseCase } from './list-occurrences.ts';
import { offerChoiceUseCase } from './offer-choice.ts';

const today = calendarDate('2026-12-17');
const afternoon = (title: string) => taskInput(title, { period: 'afternoon', skill: 'movement' });

async function withChoice() {
  const deps = await anaWithTasks([afternoon('Bicicleta'), afternoon('Pular corda'), afternoon('Dançar')]);
  const choice = await offerChoiceUseCase(deps, {
    familyId: 'f1',
    childId: 'ana',
    date: today,
    period: 'afternoon',
    taskIds: ['id-1', 'id-2', 'id-3'],
  });
  return { deps, choice };
}

describe('escolher Tarefa', () => {
  it('CA-001-19: com 3 Tarefas na Escolha, só a escolhida vira Ocorrência no dia e as outras não aparecem como Não realizadas', async () => {
    const { deps, choice } = await withChoice();

    await chooseTaskUseCase(deps, { childId: 'ana', choiceId: choice.id, taskId: 'id-2' });

    const day = await listOccurrencesUseCase(deps, { familyId: 'f1', childId: 'ana', from: today, to: today });
    // As outras não existem no dia, então não há o que virar Não realizada.
    expect(day.map((o) => o.taskId)).toEqual(['id-2']);
    // No dia seguinte, sem Escolha, as três voltam a acontecer normalmente.
    const tomorrow = calendarDate('2026-12-18');
    const next = await listOccurrencesUseCase(deps, { familyId: 'f1', childId: 'ana', from: tomorrow, to: tomorrow });
    expect(next.map((o) => o.taskId)).toEqual(['id-1', 'id-2', 'id-3']);
  });

  it('outra criança não faz a escolha, e Escolha inexistente é recusada', async () => {
    const { deps, choice } = await withChoice();
    await expect(chooseTaskUseCase(deps, { childId: 'bia', choiceId: choice.id, taskId: 'id-1' })).rejects.toMatchObject({
      code: 'choice.not-found',
    });
    await expect(chooseTaskUseCase(deps, { childId: 'ana', choiceId: 'x', taskId: 'id-1' })).rejects.toMatchObject({
      code: 'choice.not-found',
    });
  });
});
