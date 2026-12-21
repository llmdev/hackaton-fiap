import { ana, anaDay, mom } from '../../../adapters/in-memory/occurrence-scenario.ts';
import { taskInput } from '../../../adapters/in-memory/task-scenario.ts';
import { SKILL_LEVEL_THRESHOLDS } from '../../../domain/progress/rules/skill-mastery.ts';
import { isLate } from '../../../domain/occurrence/entities/occurrence.ts';
import { calendarDate } from '../../../domain/shared/calendar-date.ts';
import { reviseTask } from '../../../domain/task/entities/task.ts';
import { completeOccurrenceUseCase } from './complete-occurrence.ts';

const byLevel3 = taskInput('Arrumar a cama', { confirmation: { kind: 'by-level', level: 3 }, seeds: 4 });

describe('concluir Ocorrência', () => {
  it('CA-001-04: Tarefa "Por nível" no nível 3 e criança em Muda: concluir vai para Aguardando confirmação', async () => {
    const deps = await anaDay([byLevel3]);
    deps.skillDays.givePoints('ana', 'home', SKILL_LEVEL_THRESHOLDS[2]);

    const occurrence = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(occurrence.status).toBe('awaiting-confirmation');
    expect(deps.seeds.balanceOf('ana')).toBe(0);
  });

  it('CA-001-05: a mesma Tarefa e uma criança em Arbusto: concluir vai para Concluída e credita as sementes', async () => {
    const deps = await anaDay([byLevel3]);
    deps.skillDays.givePoints('ana', 'home', SKILL_LEVEL_THRESHOLDS[3]);

    const occurrence = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(occurrence).toMatchObject({ status: 'completed', seedsCredited: true });
    expect(deps.seeds.credits).toEqual([
      expect.objectContaining({ occurrenceId: occurrence.id, childId: 'ana', familyId: 'f1', skill: 'home', seeds: 4 }),
    ]);
    expect(deps.seeds.balanceOf('ana')).toBe(4);
  });

  it('CA-001-09: concluída depois do horário, as sementes creditadas têm o mesmo valor da Tarefa', async () => {
    // O relógio do cenário está ao meio-dia; o horário da Tarefa acabou às 07:30.
    const morning = taskInput('Escovar os dentes', { schedule: { start: '07:00', end: '07:30' }, seeds: 5, confirmation: { kind: 'autonomous' } });
    const deps = await anaDay([morning]);

    const occurrence = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(isLate({ ...occurrence, status: 'pending' }, deps.clock.now())).toBe(true);
    expect(occurrence.status).toBe('completed');
    expect(deps.seeds.credits.map((credit) => credit.seeds)).toEqual([5]);
  });

  it('dois toques simultâneos ou repetidos em "Terminei" creditam uma única vez', async () => {
    const deps = await anaDay([taskInput('Guardar os brinquedos', { confirmation: { kind: 'autonomous' } })]);

    await Promise.all([
      completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' }),
      completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' }),
    ]);
    const again = await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(deps.seeds.credits).toHaveLength(1);
    expect(again.history.filter((event) => event.kind === 'completed')).toHaveLength(1);
  });

  it('a edição feita hoje não muda o valor da Ocorrência de hoje', async () => {
    const deps = await anaDay([taskInput('Ler', { seeds: 2, confirmation: { kind: 'autonomous' } })]);
    const task = await deps.tasks.findById('id-1');
    if (!task) throw new Error('Tarefa do cenário não encontrada');
    await deps.tasks.save(reviseTask(task, { seeds: 9 }, calendarDate('2026-12-17')));

    await completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-1' });

    expect(deps.seeds.balanceOf('ana')).toBe(2);
  });

  it('só a criança conclui, e só Tarefa sua que acontece hoje', async () => {
    const deps = await anaDay([byLevel3, taskInput('Natação', { recurrence: { kind: 'weekly', weekdays: [1] } })]);
    await expect(completeOccurrenceUseCase(deps, { actor: mom, taskId: 'id-1' })).rejects.toMatchObject({ code: 'access.child-only' });
    const bia = { role: 'crianca', id: 'bia', familyId: 'f1' } as const;
    await expect(completeOccurrenceUseCase(deps, { actor: bia, taskId: 'id-1' })).rejects.toMatchObject({ code: 'occurrence.not-found' });
    // 17/12/2026 é quinta-feira: a Natação de segunda não acontece hoje.
    await expect(completeOccurrenceUseCase(deps, { actor: ana, taskId: 'id-2' })).rejects.toMatchObject({ code: 'occurrence.not-found' });
    await expect(completeOccurrenceUseCase(deps, { actor: ana, taskId: 'x' })).rejects.toMatchObject({ code: 'occurrence.not-found' });
  });
});
