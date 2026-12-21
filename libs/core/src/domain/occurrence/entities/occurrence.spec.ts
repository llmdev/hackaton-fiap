import { calendarDate } from '../../shared/calendar-date.ts';
import type { ConfirmationMode, TaskRevision } from '../../task/entities/task.ts';
import type { PlannedOccurrence } from '../../task/rules/occurrence-schedule.ts';
import {
  closeOccurrenceDay,
  completeOccurrence,
  confirmOccurrence,
  isLate,
  type Occurrence,
  type OccurrenceActor,
  occurrenceIdOf,
  openOccurrence,
  pauseOccurrence,
  requestReview,
  resumeOccurrence,
  startOccurrence,
} from './occurrence.ts';

const date = calendarDate('2026-12-17');
const at = new Date('2026-12-17T10:00:00-03:00');
const ana: OccurrenceActor = { role: 'crianca', id: 'ana' };
const mom: OccurrenceActor = { role: 'responsavel', id: 'mom' };

function revision(confirmation: ConfirmationMode, overrides: Partial<TaskRevision> = {}): TaskRevision {
  return {
    title: 'Arrumar a cama',
    icon: 'bed',
    skill: 'home',
    steps: [],
    recurrence: { kind: 'daily' },
    period: 'morning',
    schedule: null,
    timing: { kind: 'none' },
    confirmation,
    seeds: 3,
    childCanReorder: false,
    effectiveFrom: date,
    ...overrides,
  };
}

function open(confirmation: ConfirmationMode = { kind: 'autonomous' }, overrides: Partial<TaskRevision> = {}): Occurrence {
  const planned: PlannedOccurrence = { taskId: 't1', childId: 'ana', date, position: 0, definition: revision(confirmation, overrides) };
  return openOccurrence(planned, 'f1');
}

function awaiting(): Occurrence {
  return completeOccurrence(open({ kind: 'guardian' }), { by: ana, at, childLevel: 1 }).occurrence;
}

describe('Ocorrência', () => {
  it('abre Pendente, com id natural de Tarefa e dia e uma cópia da definição do dia', () => {
    const occurrence = open({ kind: 'guardian' });
    expect(occurrence).toMatchObject({
      id: occurrenceIdOf('t1', date),
      familyId: 'f1',
      childId: 'ana',
      status: 'pending',
      seeds: 3,
      skill: 'home',
      confirmation: { kind: 'guardian' },
      attempt: 0,
      seedsCredited: false,
    });
    expect(occurrence.id).toBe('t1@2026-12-17');
  });

  it('começa, pausa e retoma, registrando cada passo no histórico', () => {
    const started = startOccurrence(open(), ana, at);
    const paused = pauseOccurrence(started, ana, at);
    const resumed = resumeOccurrence(paused, ana, at);
    expect([started.status, paused.status, resumed.status]).toEqual(['in-progress', 'paused', 'in-progress']);
    expect(resumed.history.map((event) => event.kind)).toEqual(['started', 'paused', 'resumed']);
  });

  it('repetir começar, pausar ou retomar não muda nada', () => {
    const started = startOccurrence(open(), ana, at);
    expect(startOccurrence(started, ana, at)).toBe(started);
    expect(resumeOccurrence(started, ana, at)).toBe(started);
    const paused = pauseOccurrence(started, ana, at);
    expect(pauseOccurrence(paused, ana, at)).toBe(paused);
  });

  it('recusa transições fora de ordem', () => {
    expect(() => pauseOccurrence(open(), ana, at)).toThrow(expect.objectContaining({ code: 'occurrence.cannot-pause' }));
    expect(() => resumeOccurrence(open(), ana, at)).toThrow(expect.objectContaining({ code: 'occurrence.cannot-resume' }));
    expect(() => startOccurrence(awaiting(), ana, at)).toThrow(expect.objectContaining({ code: 'occurrence.cannot-start' }));
  });

  it('concluir sem confirmação vai para Concluída e gera o crédito uma única vez', () => {
    const first = completeOccurrence(startOccurrence(open(), ana, at), { by: ana, at, childLevel: 1 });
    expect(first.occurrence).toMatchObject({ status: 'completed', attempt: 1, seedsCredited: true });
    expect(first.credit).toEqual({ occurrenceId: 't1@2026-12-17', familyId: 'f1', childId: 'ana', skill: 'home', seeds: 3, at });

    const again = completeOccurrence(first.occurrence, { by: ana, at, childLevel: 1 });
    expect(again).toEqual({ occurrence: first.occurrence, credit: null });
  });

  it('concluir direto de Pendente ou de Pausada também vale (Tarefa sem tempo)', () => {
    expect(completeOccurrence(open(), { by: ana, at, childLevel: 1 }).occurrence.status).toBe('completed');
    const paused = pauseOccurrence(startOccurrence(open(), ana, at), ana, at);
    expect(completeOccurrence(paused, { by: ana, at, childLevel: 1 }).occurrence.status).toBe('completed');
  });

  it('com confirmação, fica Aguardando confirmação sem crédito; concluir de novo não muda nada', () => {
    const occurrence = awaiting();
    expect(occurrence).toMatchObject({ status: 'awaiting-confirmation', seedsCredited: false });
    expect(occurrence.history.at(-1)?.kind).toBe('submitted-for-confirmation');
    expect(completeOccurrence(occurrence, { by: ana, at, childLevel: 1 })).toEqual({ occurrence, credit: null });
  });

  it('confirmar credita uma vez e registra quem confirmou; confirmar de novo não credita', () => {
    const { occurrence, credit } = confirmOccurrence(awaiting(), mom, at);
    expect(occurrence).toMatchObject({ status: 'confirmed', seedsCredited: true });
    expect(credit?.seeds).toBe(3);
    expect(occurrence.history.at(-1)).toEqual({ kind: 'confirmed', at, by: mom });

    expect(confirmOccurrence(occurrence, { role: 'responsavel', id: 'dad' }, at)).toEqual({ occurrence, credit: null });
  });

  it('só confirma ou pede revisão do que aguarda confirmação', () => {
    expect(() => confirmOccurrence(open(), mom, at)).toThrow(expect.objectContaining({ code: 'occurrence.not-awaiting-confirmation' }));
    expect(() => requestReview(open(), mom, 'Faltou o travesseiro', at)).toThrow(
      expect.objectContaining({ code: 'occurrence.not-awaiting-confirmation' }),
    );
  });

  it('pedir revisão volta para Pendente com o comentário e exige comentário', () => {
    const reviewed = requestReview(awaiting(), mom, '  Faltou o travesseiro ', at);
    expect(reviewed).toMatchObject({ status: 'pending', reviewComment: 'Faltou o travesseiro', seedsCredited: false });
    expect(reviewed.history.at(-1)).toEqual({ kind: 'review-requested', at, by: mom, comment: 'Faltou o travesseiro' });
    expect(() => requestReview(awaiting(), mom, '   ', at)).toThrow(
      expect.objectContaining({ code: 'occurrence.review-comment-required' }),
    );

    // Ao concluir de novo, o comentário sai e começa um novo ciclo de confirmação.
    const again = completeOccurrence(reviewed, { by: ana, at, childLevel: 1 }).occurrence;
    expect(again).toMatchObject({ status: 'awaiting-confirmation', attempt: 2, reviewComment: null });
  });

  it('o fim do dia vira Não realizada só o que não foi concluído', () => {
    const started = startOccurrence(open(), ana, at);
    expect(closeOccurrenceDay(open(), at)).toMatchObject({ status: 'not-done', seedsCredited: false });
    expect(closeOccurrenceDay(started, at).status).toBe('not-done');
    expect(closeOccurrenceDay(open(), at).history.at(-1)).toEqual({ kind: 'not-done', at, by: null });

    const waiting = awaiting();
    expect(closeOccurrenceDay(waiting, at)).toBe(waiting);
    const done = completeOccurrence(open(), { by: ana, at, childLevel: 1 }).occurrence;
    expect(closeOccurrenceDay(done, at)).toBe(done);
  });

  it('Não realizada não pode mais ser concluída', () => {
    const notDone = closeOccurrenceDay(open(), at);
    expect(() => completeOccurrence(notDone, { by: ana, at, childLevel: 1 })).toThrow(
      expect.objectContaining({ code: 'occurrence.closed' }),
    );
    expect(closeOccurrenceDay(notDone, at)).toBe(notDone);
  });

  it('Atrasada é só um aviso: depois do fim do horário, enquanto pode ser concluída', () => {
    const scheduled = open({ kind: 'autonomous' }, { schedule: { start: '07:00', end: '07:30' } });
    expect(isLate(scheduled, new Date('2026-12-17T07:15:00-03:00'))).toBe(false);
    expect(isLate(scheduled, new Date('2026-12-17T07:31:00-03:00'))).toBe(true);
    expect(isLate(scheduled, new Date('2026-12-18T06:00:00-03:00'))).toBe(true);
    expect(isLate(scheduled, new Date('2026-12-16T23:00:00-03:00'))).toBe(false);
    expect(isLate(open(), new Date('2026-12-17T23:00:00-03:00'))).toBe(false);
    const done = completeOccurrence(scheduled, { by: ana, at, childLevel: 1 }).occurrence;
    expect(isLate(done, new Date('2026-12-17T23:00:00-03:00'))).toBe(false);
  });
});
