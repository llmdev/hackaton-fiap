import { calendarDate } from '../../shared/calendar-date.ts';
import { createTask, type TaskInput } from '../../task/entities/task.ts';
import { planOccurrences } from '../../task/rules/occurrence-schedule.ts';
import { openOccurrence, startOccurrence } from '../entities/occurrence.ts';
import { buildDayItems, featuredItem, periodAt } from './day-view.ts';

const today = calendarDate('2026-12-17');
const at = (time: string) => new Date(`2026-12-17T${time}:00-03:00`);
const kid = { role: 'crianca', id: 'ana' } as const;

function input(title: string, overrides: Partial<TaskInput> = {}): TaskInput {
  return { title, icon: 'estrela', skill: 'home', recurrence: { kind: 'daily' }, period: 'morning', seeds: 2, ...overrides };
}

function plan(...inputs: TaskInput[]) {
  const tasks = inputs.map((task, index) =>
    createTask({ id: `t${index + 1}`, familyId: 'f1', childId: 'ana', position: index, today, input: task }),
  );
  return planOccurrences(tasks, [], today, today);
}

describe('visão do dia da criança', () => {
  it('sem linha gravada, a Ocorrência aparece Pendente com a definição do dia, na ordem do dia', () => {
    const planned = plan(input('Jantar', { period: 'evening' }), input('Escovar os dentes', { steps: ['Pegar a escova'] }));
    const items = buildDayItems(planned, [], at('08:00'));
    expect(items.map((item) => [item.title, item.period, item.status])).toEqual([
      ['Escovar os dentes', 'morning', 'pending'],
      ['Jantar', 'evening', 'pending'],
    ]);
    expect(items[0]).toMatchObject({ occurrenceId: 't2@2026-12-17', steps: ['Pegar a escova'], reviewComment: null });
  });

  it('com linha gravada, vale o estado e a cópia guardada na Ocorrência', () => {
    const [planned] = plan(input('Ler', { seeds: 2 }));
    if (!planned) throw new Error('sem plano');
    const started = { ...startOccurrence(openOccurrence(planned, 'f1'), kid, at('08:00')), seeds: 5 };
    const [item] = buildDayItems([planned], [started], at('08:10'));
    expect(item).toMatchObject({ status: 'in-progress', seeds: 5 });
  });

  it('marca Atrasada quando o horário passou e a Ocorrência ainda pode ser concluída', () => {
    const planned = plan(input('Mochila', { schedule: { start: '07:30', end: '07:45' } }));
    expect(buildDayItems(planned, [], at('07:40'))[0]?.late).toBe(false);
    expect(buildDayItems(planned, [], at('08:00'))[0]?.late).toBe(true);
  });

  it('CA-001-20: só Tarefa sem horário e com a permissão pode ser reordenada pela criança', () => {
    const planned = plan(
      input('Escola', { schedule: { start: '07:00', end: '12:00' } }),
      input('Bicicleta', { childCanReorder: true }),
      input('Lição'),
    );
    expect(buildDayItems(planned, [], at('08:00')).map((item) => [item.title, item.canReorder])).toEqual([
      ['Escola', false],
      ['Bicicleta', true],
      ['Lição', false],
    ]);
  });

  it('período do dia: manhã até 11:59, tarde até 17:59, noite depois', () => {
    expect([periodAt(at('11:59')), periodAt(at('12:00')), periodAt(at('17:59')), periodAt(at('18:00'))]).toEqual([
      'morning',
      'afternoon',
      'afternoon',
      'evening',
    ]);
  });
});

describe('atividade em destaque', () => {
  const planned = plan(
    input('Escovar', { period: 'morning' }),
    input('Mochila', { period: 'morning', schedule: { start: '07:30', end: '07:45' } }),
    input('Ler', { period: 'afternoon' }),
    input('Jantar', { period: 'evening' }),
  );

  it('a que está em andamento vem antes de tudo', () => {
    const reading = planned.find((item) => item.taskId === 't3');
    if (!reading) throw new Error('sem plano');
    const started = startOccurrence(openOccurrence(reading, 'f1'), kid, at('07:00'));
    expect(featuredItem(buildDayItems(planned, [started], at('07:35')), at('07:35'))?.title).toBe('Ler');
  });

  it('depois, a Pendente cujo horário contém agora', () => {
    expect(featuredItem(buildDayItems(planned, [], at('07:35')), at('07:35'))?.title).toBe('Mochila');
  });

  it('senão, a primeira Pendente do período atual ou seguinte', () => {
    expect(featuredItem(buildDayItems(planned, [], at('06:50')), at('06:50'))?.title).toBe('Escovar');
    expect(featuredItem(buildDayItems(planned, [], at('13:00')), at('13:00'))?.title).toBe('Ler');
  });

  it('sem Pendente no período atual ou depois, não há destaque', () => {
    const late = plan(input('Escovar', { period: 'morning' }));
    expect(featuredItem(buildDayItems(late, [], at('19:00')), at('19:00'))).toBeNull();
  });
});
