import { InMemoryChildRepository } from '../../../adapters/in-memory/in-memory-child-repository.ts';
import { InMemoryFocusBlockRepository } from '../../../adapters/in-memory/in-memory-focus-block-repository.ts';
import { InMemoryWeeklyAgenda } from '../../../adapters/in-memory/in-memory-weekly-agenda.ts';
import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { createChild } from '../../../domain/family/entities/child.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import type { TaskInput } from '../../../domain/task/entities/task.ts';
import { createTaskUseCase } from '../../task/use-cases/create-task.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';
import { getWeeklyDashboardUseCase } from './get-weekly-dashboard.ts';

// Quinta, 17/12/2026, ao meio-dia de São Paulo: a semana vai de segunda 14 a domingo 20.
const noon17 = new Date('2026-12-17T12:00:00-03:00');
const autonomous = { confirmation: { kind: 'autonomous' } } as const;

/** O cenário do "Meu dia" com as crianças cadastradas (ana e bia na f1, caio na f2) e os blocos de foco. */
async function familyWeek(inputs: readonly TaskInput[], now = noon17) {
  const deps = await anaDay(inputs, now);
  const children = new InMemoryChildRepository();
  const child = (id: string, familyId: string, nickname: string, minutes: number) =>
    createChild({
      id,
      familyId,
      nickname,
      birthYear: 2018,
      avatarTone: 'manha',
      currentYear: 2026,
      now: new Date(Date.UTC(2026, 0, 1, 0, minutes)),
    });
  await children.save(child('ana', 'f1', 'Ana', 1));
  await children.save(child('bia', 'f1', 'Bia', 2));
  await children.save(child('caio', 'f2', 'Caio', 3));
  return { ...deps, children, focusBlocks: new InMemoryFocusBlockRepository() };
}

describe('painel semanal do Responsável', () => {
  it('monta a semana de segunda a domingo com as Ocorrências por período e o progresso de cada dia', async () => {
    const deps = await familyWeek([taskInput('Escovar os dentes'), taskInput('Jantar', { period: 'evening', ...autonomous })]);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' }); // por nível 3 e Ana em Semente: aguarda
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' }); // autônoma: feita

    const dashboard = await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana' });

    expect(dashboard).toMatchObject({ today: '2026-12-17', currentTime: '12:00', currentPeriod: 'afternoon' });
    expect([dashboard.weekStart, dashboard.weekEnd]).toEqual(['2026-12-14', '2026-12-20']);
    expect(dashboard.days.map((day) => day.date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    // As Tarefas foram criadas hoje: antes de quinta não há Ocorrências.
    expect(dashboard.days.map((day) => day.progress.total)).toEqual([0, 0, 0, 2, 2, 2, 2]);

    const today = dashboard.days[3];
    expect(today?.isToday).toBe(true);
    expect(today?.progress).toEqual({ done: 1, awaiting: 1, total: 2 });
    expect(today?.periods.map((group) => [group.period, group.items.map((item) => [item.title, item.status])])).toEqual([
      ['morning', [['Escovar os dentes', 'awaiting-confirmation']]],
      ['afternoon', []],
      ['evening', [['Jantar', 'completed']]],
    ]);
    expect(dashboard.days[4]?.periods[0]?.items[0]).toMatchObject({ title: 'Escovar os dentes', status: 'pending' });
    expect(dashboard.week).toEqual({ done: 1, awaiting: 1, total: 8 });
  });

  it('só lê: as Ocorrências previstas da semana não são gravadas', async () => {
    const deps = await familyWeek([taskInput('Ler')]);
    await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana' });
    expect(await deps.occurrences.listByChild('ana', calendarDate('2026-12-14'), calendarDate('2026-12-20'))).toEqual([]);
  });

  it('mostra a semana pedida por qualquer dia dela', async () => {
    const deps = await familyWeek([taskInput('Ler')]);
    const next = await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana', week: calendarDate('2026-12-23') });
    expect([next.weekStart, next.weekEnd]).toEqual(['2026-12-21', '2026-12-27']);
    expect(next.days.every((day) => !day.isToday && day.progress.total === 1)).toBe(true);
    expect(next.today).toBe('2026-12-17');
  });

  it('CA-002-13: às 23h50 de domingo em São Paulo, hoje e a semana são os de São Paulo', async () => {
    // 23h50 de domingo, 20/12, em São Paulo já é segunda, 21/12, em UTC.
    const sundayNight = new Date('2026-12-21T02:50:00.000Z');
    const deps = await familyWeek([taskInput('Separar a roupa', { period: 'evening' })], sundayNight);
    const dashboard = await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana' });
    expect(dashboard).toMatchObject({ today: '2026-12-20', weekStart: '2026-12-14', weekEnd: '2026-12-20' });
    expect(dashboard.currentTime).toBe('23:50');
    expect(dashboard.days[6]).toMatchObject({ date: '2026-12-20', isToday: true });
  });

  it('"Esperando você" traz o que aguarda confirmação de dias anteriores, em qualquer semana mostrada', async () => {
    const tuesday = new Date('2026-12-15T09:00:00-03:00');
    const deps = await familyWeek([taskInput('Arrumar a cama', { seeds: 4 })], tuesday);
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    deps.clock.advanceMinutes(2 * 24 * 60); // quinta, 17/12

    const lastWeek = await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana', week: calendarDate('2026-12-08') });
    expect(lastWeek.waiting).toEqual([
      {
        occurrenceId: 'id-1@2026-12-15',
        taskId: 'id-1',
        date: '2026-12-15',
        period: 'morning',
        title: 'Arrumar a cama',
        icon: 'star',
        skill: 'home',
        seeds: 4,
        since: tuesday,
      },
    ]);
    expect(lastWeek.family.find((child) => child.childId === 'ana')?.waiting).toBe(1);
  });

  it('visão da família: um resumo por criança, na ordem do cadastro, com o foco do dia', async () => {
    const deps = await familyWeek([taskInput('Ler', autonomous), taskInput('Regar')]);
    await createTaskUseCase(deps, { familyId: 'f1', target: { kind: 'child', childId: 'bia' }, task: taskInput('Desenhar') });
    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    const block = (id: string, startedAt: string, status: 'done' | 'interrupted') => ({
      id,
      familyId: 'f1',
      childId: 'ana',
      minutes: 10,
      startedAt: new Date(startedAt),
      status,
      endedAt: new Date(new Date(startedAt).getTime() + 10 * 60 * 1000),
    });
    await deps.focusBlocks.save(block('b1', '2026-12-17T09:00:00-03:00', 'done'));
    await deps.focusBlocks.save(block('b2', '2026-12-17T10:00:00-03:00', 'done'));
    await deps.focusBlocks.save(block('b3', '2026-12-17T11:00:00-03:00', 'interrupted'));
    await deps.focusBlocks.save(block('b4', '2026-12-16T09:00:00-03:00', 'done'));

    const dashboard = await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana' });
    expect(dashboard.focus).toEqual({ blocksDoneToday: 2 });
    expect(dashboard.family).toEqual([
      {
        childId: 'ana',
        nickname: 'Ana',
        avatarTone: 'manha',
        hasPhoto: false,
        today: { done: 1, awaiting: 0, total: 2 },
        waiting: 0,
        focusBlocksToday: 2,
      },
      {
        childId: 'bia',
        nickname: 'Bia',
        avatarTone: 'manha',
        hasPhoto: false,
        today: { done: 0, awaiting: 0, total: 1 },
        waiting: 0,
        focusBlocksToday: 0,
      },
    ]);

    const bia = await getWeeklyDashboardUseCase(deps, mom, { childId: 'bia' });
    expect(bia.focus).toEqual({ blocksDoneToday: 0 });
    expect(bia.days[3]?.periods[0]?.items.map((item) => item.title)).toEqual(['Desenhar']);
  });

  it('CA-002-08: só o Responsável da Família da criança abre o painel', async () => {
    const deps = await familyWeek([taskInput('Ler')]);
    const otherFamily = { role: 'responsavel', id: 'pai-caio', familyId: 'f2' } as const;
    await expect(getWeeklyDashboardUseCase(deps, otherFamily, { childId: 'ana' })).rejects.toMatchObject({
      code: 'child.not-in-family',
    });
    await expect(getWeeklyDashboardUseCase(deps, mom, { childId: 'caio' })).rejects.toMatchObject({
      code: 'child.not-in-family',
    });
    await expect(getWeeklyDashboardUseCase(deps, ana, { childId: 'ana' })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    // A visão da família não mostra crianças de outra Família.
    const dashboard = await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana' });
    expect(dashboard.family.map((child) => child.childId)).toEqual(['ana', 'bia']);
  });

  it('sem a porta da agenda, o dia não traz Compromissos', async () => {
    const deps = await familyWeek([taskInput('Ler')]);
    const dashboard = await getWeeklyDashboardUseCase(deps, mom, { childId: 'ana' });
    expect(dashboard.days.every((day) => !('agenda' in day))).toBe(true);
  });

  it('CA-003-18: com a porta da agenda, cada dia traz os Compromissos da criança, que não contam no progresso', async () => {
    const deps = await familyWeek([taskInput('Ler')]);
    const exam = {
      id: 'c1',
      date: calendarDate('2026-12-17'),
      type: 'exam',
      title: 'Prova de Matemática',
      period: 'afternoon',
      time: { start: '13:00', end: null },
    } as const;
    const due = { ...exam, id: 'c2', type: 'due', title: 'Entrega da maquete', period: 'morning', time: null } as const;
    const agenda = new InMemoryWeeklyAgenda([
      { familyId: 'f1', childId: 'ana', entry: exam },
      { familyId: 'f1', childId: 'ana', entry: due },
      { familyId: 'f1', childId: 'bia', entry: { ...exam, id: 'c3', title: 'Prova da Bia' } },
      { familyId: 'f2', childId: 'ana', entry: { ...exam, id: 'c4', title: 'De outra família' } },
    ]);

    const dashboard = await getWeeklyDashboardUseCase({ ...deps, agenda }, mom, { childId: 'ana' });
    const today = dashboard.days[3];
    expect(today?.agenda?.map((entry) => entry.title)).toEqual(['Entrega da maquete', 'Prova de Matemática']);
    expect(dashboard.days[4]?.agenda).toEqual([]);
    expect(today?.progress).toEqual({ done: 0, awaiting: 0, total: 1 });
    expect(dashboard.week.total).toBe(4);
  });
});
