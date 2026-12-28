import { ALL_CHILDREN, choiceFormSchema, taskFormSchema, taskInputSchema, taskSchema, type TaskFormInput } from './task.ts';

const form = (overrides: Partial<TaskFormInput> = {}): TaskFormInput => ({
  target: 'lia',
  title: ' Arrumar a mochila ',
  icon: 'escola',
  skill: 'organization',
  steps: ['Tire tudo da mochila', ' ', 'Feche e deixe perto da porta'],
  period: 'morning',
  repeat: 'weekly',
  weekdays: ['1', '3', '5'],
  timing: 'none',
  seeds: '3',
  confirmation: 'by-level',
  level: '3',
  ...overrides,
});

function fieldErrors(input: TaskFormInput): Record<string, string> {
  const result = taskFormSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [String(issue.path[0]), issue.message]));
}

describe('schemas de Tarefa', () => {
  it('formulário semanal vira a TaskInput do core, sem etapas vazias', () => {
    expect(taskFormSchema.parse(form())).toEqual({
      target: { kind: 'child', childId: 'lia' },
      task: {
        title: 'Arrumar a mochila',
        icon: 'escola',
        skill: 'organization',
        steps: ['Tire tudo da mochila', 'Feche e deixe perto da porta'],
        recurrence: { kind: 'weekly', weekdays: [1, 3, 5] },
        period: 'morning',
        schedule: null,
        timing: { kind: 'none' },
        confirmation: { kind: 'by-level', level: 3 },
        seeds: 3,
        childCanReorder: false,
      },
    });
  });

  it('CA-001-03: "Todas as crianças" vira o alvo de todas as crianças', () => {
    expect(taskFormSchema.parse(form({ target: ALL_CHILDREN })).target).toEqual({ kind: 'all-children' });
  });

  it('com horário, guarda início e fim e desliga "a criança pode mudar a ordem"', () => {
    const { task } = taskFormSchema.parse(
      form({ repeat: 'daily', hasSchedule: 'on', start: '07:30', end: '07:45', childCanReorder: 'on', confirmation: 'guardian' }),
    );
    expect(task).toMatchObject({
      recurrence: { kind: 'daily' },
      schedule: { start: '07:30', end: '07:45' },
      childCanReorder: false,
      confirmation: { kind: 'guardian' },
    });
  });

  it('lê o tempo da tarefa: guiada com tempo mínimo ou tempo máximo', () => {
    expect(taskFormSchema.parse(form({ timing: 'guided', durationMinutes: '20', minimumTime: 'on' })).task.timing).toEqual({
      kind: 'guided',
      durationMinutes: 20,
      minimumTime: true,
    });
    expect(taskFormSchema.parse(form({ timing: 'max', limitMinutes: '60' })).task.timing).toEqual({ kind: 'max', limitMinutes: 60 });
  });

  it('aponta cada erro para o campo do formulário', () => {
    expect(fieldErrors(form({ target: '', title: ' ', seeds: '11' }))).toMatchObject({
      target: 'Escolha para quem é a tarefa.',
      title: 'Dê um nome para a tarefa.',
      seeds: 'O valor vai de 1 a 10 sementes.',
    });
    expect(fieldErrors(form({ weekdays: [] }))).toHaveProperty('weekdays');
    expect(fieldErrors(form({ repeat: 'once', date: '' }))).toHaveProperty('date');
    expect(fieldErrors(form({ hasSchedule: 'on', start: '7h', end: '' }))).toHaveProperty('start');
    expect(fieldErrors(form({ timing: 'guided', durationMinutes: '0' }))).toHaveProperty('durationMinutes');
    expect(fieldErrors(form({ timing: 'max', limitMinutes: 'x' }))).toHaveProperty('limitMinutes');
    expect(fieldErrors(form({ level: '7' }))).toHaveProperty('level');
    expect(fieldErrors(form({ skill: 'cozinhar' }))).toHaveProperty('skill');
  });

  it('a TaskInput da API recusa Habilidade fora da lista e sementes fora de 1 a 10', () => {
    const base = { title: 'Ler', icon: 'estrela', skill: 'studies', recurrence: { kind: 'daily' }, period: 'evening', seeds: 2 };
    expect(taskInputSchema.safeParse(base).success).toBe(true);
    expect(taskInputSchema.safeParse({ ...base, skill: 'cozinhar' }).success).toBe(false);
    expect(taskInputSchema.safeParse({ ...base, seeds: 0 }).success).toBe(false);
  });

  it('a Tarefa da API traz a definição atual completa', () => {
    const dto = {
      id: 't1',
      childId: 'lia',
      position: 0,
      title: 'Ler',
      icon: 'estrela',
      skill: 'studies',
      steps: [],
      recurrence: { kind: 'once', date: '2026-12-20' },
      period: 'evening',
      schedule: null,
      timing: { kind: 'none' },
      confirmation: { kind: 'autonomous' },
      seeds: 2,
      childCanReorder: true,
    };
    expect(taskSchema.parse(dto)).toEqual(dto);
    expect(taskSchema.safeParse({ ...dto, timing: undefined }).success).toBe(false);
  });

  it('CA-001-19: a Escolha oferece 2 ou 3 Tarefas', () => {
    const choice = { childId: 'lia', date: '2026-12-20', period: 'afternoon', taskIds: ['t1', 't2'] };
    expect(choiceFormSchema.parse(choice)).toEqual(choice);
    expect(choiceFormSchema.safeParse({ ...choice, taskIds: ['t1'] }).success).toBe(false);
    expect(choiceFormSchema.safeParse({ ...choice, taskIds: ['t1', 't2', 't3', 't4'] }).success).toBe(false);
  });
});
