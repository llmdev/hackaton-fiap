import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { createGift, occurrenceSeedEntry } from '../../../domain/seeds/entities/seed-entry.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { chooseMyTaskUseCase } from '../../task/use-cases/my-tasks.ts';
import { editFamilyTaskUseCase, offerFamilyChoiceUseCase } from '../../task/use-cases/manage-tasks.ts';
import { startOccurrenceUseCase } from './occurrence-progress.ts';
import { getChildDayUseCase, getMyDayUseCase } from './get-child-day.ts';

const today = calendarDate('2026-12-17');

describe('Meu dia da criança', () => {
  it('lista as Ocorrências de hoje na ordem do dia, com destaque e saldo', async () => {
    const deps = await anaDay([taskInput('Jantar', { period: 'evening' }), taskInput('Escovar os dentes')]);
    await deps.seeds.add(createGift({ id: 'g1', familyId: 'f1', childId: 'ana', seeds: 3, by: 'mom', at: new Date() }));

    const day = await getMyDayUseCase(deps, ana);
    expect(day.date).toBe(today);
    expect(day.currentPeriod).toBe('afternoon');
    expect(day.items.map((item) => item.title)).toEqual(['Escovar os dentes', 'Jantar']);
    // Ao meio-dia a manhã já passou: o destaque é a próxima Pendente, o Jantar.
    expect(day.featuredOccurrenceId).toBe('id-1@2026-12-17');
    expect(day.seedBalance).toBe(3);
  });

  it('mostra o estado gravado e não grava nada ao ler', async () => {
    const deps = await anaDay([taskInput('Ler')]);
    await getMyDayUseCase(deps, ana);
    expect(await deps.occurrences.listByChild('ana', today, today)).toEqual([]);

    await startOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });
    const day = await getMyDayUseCase(deps, ana);
    expect(day.items[0]?.status).toBe('in-progress');
  });

  it('CA-001-19: a Escolha aparece pendente com as opções, e depois de escolher só a escolhida fica no dia', async () => {
    const afternoon = { period: 'afternoon' } as const;
    const deps = await anaDay([taskInput('Bicicleta', afternoon), taskInput('Pular corda', afternoon), taskInput('Regar', afternoon)]);
    const choice = await offerFamilyChoiceUseCase(deps, mom, {
      childId: 'ana',
      date: today,
      period: 'afternoon',
      taskIds: ['id-1', 'id-2', 'id-3'],
    });

    const before = await getMyDayUseCase(deps, ana);
    expect(before.items).toEqual([]);
    expect(before.pendingChoices).toEqual([
      {
        choiceId: choice.id,
        period: 'afternoon',
        options: [
          { taskId: 'id-1', title: 'Bicicleta', icon: 'star', skill: 'home', seeds: 2 },
          { taskId: 'id-2', title: 'Pular corda', icon: 'star', skill: 'home', seeds: 2 },
          { taskId: 'id-3', title: 'Regar', icon: 'star', skill: 'home', seeds: 2 },
        ],
      },
    ]);

    await chooseMyTaskUseCase(deps, ana, { choiceId: choice.id, taskId: 'id-2' });
    const after = await getMyDayUseCase(deps, ana);
    expect(after.pendingChoices).toEqual([]);
    expect(after.items.map((item) => [item.title, item.status])).toEqual([['Pular corda', 'pending']]);
  });

  it('CA-001-02: a edição de hoje não muda o item de hoje', async () => {
    const deps = await anaDay([taskInput('Ler', { seeds: 2 })]);
    await editFamilyTaskUseCase(deps, mom, 'id-1', { title: 'Ler um capítulo', seeds: 4 });
    const [item] = (await getMyDayUseCase(deps, ana)).items;
    expect(item).toMatchObject({ title: 'Ler', seeds: 2 });
  });

  it('CA-002-13: às 23h50 em São Paulo vale a data de São Paulo, não a do servidor', async () => {
    // 23h50 de 17/12 em São Paulo já é 18/12 em UTC.
    const deps = await anaDay([taskInput('Separar a roupa', { recurrence: { kind: 'once', date: today }, period: 'evening' })], new Date('2026-12-18T02:50:00.000Z'));
    const day = await getMyDayUseCase(deps, ana);
    expect(day.date).toBe(today);
    expect(day.items.map((item) => item.title)).toEqual(['Separar a roupa']);
  });

  it('CA-002-08: cada um vê só o que é da própria Família; o Responsável vê o dia de uma Criança dela', async () => {
    const deps = await anaDay([taskInput('Ler')]);
    await deps.seeds.add(occurrenceSeedEntry({ occurrenceId: 'x', familyId: 'f2', childId: 'ana', skill: 'home', seeds: 9, at: new Date() }));
    expect((await getChildDayUseCase(deps, mom, 'ana')).seedBalance).toBe(0);

    const otherFamily = { role: 'responsavel', id: 'pai-caio', familyId: 'f2' } as const;
    await expect(getChildDayUseCase(deps, otherFamily, 'ana')).rejects.toMatchObject({ code: 'child.not-in-family' });
    await expect(getChildDayUseCase(deps, ana, 'bia')).rejects.toMatchObject({ code: 'access.other-child' });
  });

  it('o "Meu dia" pela API é só da sessão da criança', async () => {
    const deps = await anaDay([]);
    await expect(getMyDayUseCase(deps, mom)).rejects.toMatchObject({ code: 'access.child-only' });
  });
});
