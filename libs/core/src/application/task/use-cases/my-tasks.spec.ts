import { ana, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { anaWithTasks, taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { currentDefinition, type TaskInput } from '../../../domain/task/entities/task.ts';
import { offerFamilyChoiceUseCase } from './manage-tasks.ts';
import { chooseMyTaskUseCase, reorderMyTaskUseCase } from './my-tasks.ts';

const today = calendarDate('2026-12-17'); // quinta-feira
const movable = (title: string, overrides: Partial<TaskInput> = {}) => taskInput(title, { childCanReorder: true, ...overrides });

async function order(deps: Awaited<ReturnType<typeof anaWithTasks>>) {
  const tasks = await deps.tasks.listByChild('ana');
  return tasks
    .filter((task) => currentDefinition(task).period === 'morning')
    .sort((a, b) => a.position - b.position)
    .map((task) => currentDefinition(task).title);
}

describe('Eu escolho: escolher', () => {
  async function withChoice() {
    const afternoon = { period: 'afternoon' } as const;
    const deps = await anaWithTasks([taskInput('Bicicleta', afternoon), taskInput('Pular corda', afternoon)]);
    const choice = await offerFamilyChoiceUseCase(deps, mom, { childId: 'ana', date: today, period: 'afternoon', taskIds: ['id-1', 'id-2'] });
    return { deps, choice };
  }

  it('CA-001-19: escolher de novo a mesma não muda nada; trocar a escolha é recusado', async () => {
    const { deps, choice } = await withChoice();
    expect(await chooseMyTaskUseCase(deps, ana, { choiceId: choice.id, taskId: 'id-1' })).toMatchObject({ chosenTaskId: 'id-1' });
    expect(await chooseMyTaskUseCase(deps, ana, { choiceId: choice.id, taskId: 'id-1' })).toMatchObject({ chosenTaskId: 'id-1' });
    await expect(chooseMyTaskUseCase(deps, ana, { choiceId: choice.id, taskId: 'id-2' })).rejects.toMatchObject({ code: 'choice.already-chosen' });
  });

  it('CA-002-07 e CA-002-08: só a própria criança escolhe; a Escolha de outra é tratada como inexistente', async () => {
    const { deps, choice } = await withChoice();
    await expect(chooseMyTaskUseCase(deps, mom, { choiceId: choice.id, taskId: 'id-1' })).rejects.toMatchObject({ code: 'access.child-only' });
    const caio = { role: 'crianca', id: 'caio', familyId: 'f2' } as const;
    await expect(chooseMyTaskUseCase(deps, caio, { choiceId: choice.id, taskId: 'id-1' })).rejects.toMatchObject({ code: 'choice.not-found' });
  });
});

describe('Eu escolho: mudar a ordem', () => {
  it('sobe e desce uma Tarefa com a permissão entre as do dia', async () => {
    const deps = await anaWithTasks([taskInput('Escovar'), movable('Bicicleta'), taskInput('Ler')]);
    await reorderMyTaskUseCase(deps, ana, { taskId: 'id-2', direction: 'up' });
    expect(await order(deps)).toEqual(['Bicicleta', 'Escovar', 'Ler']);
    await reorderMyTaskUseCase(deps, ana, { taskId: 'id-2', direction: 'down' });
    await reorderMyTaskUseCase(deps, ana, { taskId: 'id-2', direction: 'down' });
    expect(await order(deps)).toEqual(['Escovar', 'Ler', 'Bicicleta']);
  });

  it('pula as Tarefas do período que não acontecem hoje', async () => {
    const saturday = { recurrence: { kind: 'weekly', weekdays: [6] } } as const;
    const deps = await anaWithTasks([taskInput('Escovar'), taskInput('Feira', saturday), movable('Bicicleta')]);
    await reorderMyTaskUseCase(deps, ana, { taskId: 'id-3', direction: 'up' });
    expect(await order(deps)).toEqual(['Bicicleta', 'Escovar', 'Feira']);
  });

  it('não passa do começo nem do fim do período', async () => {
    const deps = await anaWithTasks([movable('Bicicleta'), taskInput('Ler')]);
    await expect(reorderMyTaskUseCase(deps, ana, { taskId: 'id-1', direction: 'up' })).rejects.toMatchObject({ code: 'task.position-invalid' });
  });

  it('CA-001-20: Tarefa com horário, ou sem a permissão, é recusada; o vizinho com horário também fica fixo', async () => {
    const scheduled = { schedule: { start: '07:00', end: '07:30' } } as const;
    const deps = await anaWithTasks([taskInput('Mochila', scheduled), movable('Bicicleta'), taskInput('Ler')]);
    await expect(reorderMyTaskUseCase(deps, ana, { taskId: 'id-1', direction: 'down' })).rejects.toMatchObject({ code: 'task.reorder-scheduled' });
    await expect(reorderMyTaskUseCase(deps, ana, { taskId: 'id-3', direction: 'up' })).rejects.toMatchObject({ code: 'task.reorder-not-allowed' });
    await expect(reorderMyTaskUseCase(deps, ana, { taskId: 'id-2', direction: 'up' })).rejects.toMatchObject({ code: 'task.reorder-scheduled' });
    expect(await order(deps)).toEqual(['Mochila', 'Bicicleta', 'Ler']);
  });

  it('CA-002-07 e CA-002-08: só a própria criança, e só as Tarefas dela', async () => {
    const deps = await anaWithTasks([movable('Bicicleta'), taskInput('Ler')]);
    await expect(reorderMyTaskUseCase(deps, mom, { taskId: 'id-1', direction: 'down' })).rejects.toMatchObject({ code: 'access.child-only' });
    const caio = { role: 'crianca', id: 'caio', familyId: 'f2' } as const;
    await expect(reorderMyTaskUseCase(deps, caio, { taskId: 'id-1', direction: 'down' })).rejects.toMatchObject({ code: 'task.not-found' });
  });
});
