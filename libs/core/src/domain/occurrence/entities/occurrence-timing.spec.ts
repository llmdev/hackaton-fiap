import { calendarDate } from '../../shared/calendar-date.ts';
import type { TaskRevision, TaskTiming } from '../../task/entities/task.ts';
import { closeOccurrenceDay, completeOccurrence, type Occurrence, type OccurrenceActor, openOccurrence, pauseOccurrence, resumeOccurrence, startOccurrence } from './occurrence.ts';
import {
  extendFocus,
  focusedMilliseconds,
  MinimumTimeNotReachedError,
  occurrenceClock,
  registerTimeUp,
} from './occurrence-timing.ts';

const date = calendarDate('2026-12-17');
const t0 = new Date('2026-12-17T10:00:00-03:00');
const ana: OccurrenceActor = { role: 'crianca', id: 'ana' };
const minutes = (n: number): Date => new Date(t0.getTime() + n * 60 * 1000);

function open(timing: TaskTiming): Occurrence {
  const definition: TaskRevision = {
    title: 'Ler um livro',
    icon: 'book',
    skill: 'studies',
    steps: [],
    recurrence: { kind: 'daily' },
    period: 'morning',
    schedule: null,
    timing,
    confirmation: { kind: 'autonomous' },
    seeds: 3,
    childCanReorder: false,
    effectiveFrom: date,
  };
  return openOccurrence({ taskId: 't1', childId: 'ana', date, position: 0, definition }, 'f1');
}

const guided = (minimumTime: boolean): TaskTiming => ({ kind: 'guided', durationMinutes: 20, minimumTime });

describe('tempo em foco', () => {
  it('copia o tempo da tarefa e conta só enquanto está em andamento', () => {
    let occurrence = open(guided(false));
    expect(occurrence.timing).toEqual(guided(false));
    expect(focusedMilliseconds(occurrence, minutes(5))).toBe(0);
    occurrence = startOccurrence(occurrence, ana, t0);
    expect(focusedMilliseconds(occurrence, minutes(3))).toBe(3 * 60_000);
    occurrence = pauseOccurrence(occurrence, ana, minutes(5));
    expect(focusedMilliseconds(occurrence, minutes(30))).toBe(5 * 60_000);
  });

  it('CA-001-24: pausada aos 8 minutos, sair e voltar no mesmo dia continua dos 8 minutos', () => {
    let occurrence = startOccurrence(open(guided(true)), ana, t0);
    occurrence = pauseOccurrence(occurrence, ana, minutes(8));
    // A criança sai do Modo Foco e volta horas depois, no mesmo dia.
    occurrence = resumeOccurrence(occurrence, ana, minutes(180));
    expect(occurrenceClock(occurrence, minutes(180))).toMatchObject({ elapsedMs: 8 * 60_000, remainingMs: 12 * 60_000, running: true });
    expect(occurrenceClock(occurrence, minutes(182))?.elapsedMs).toBe(10 * 60_000);
  });

  it('para de contar ao concluir ou ao fim do dia', () => {
    const done = completeOccurrence(startOccurrence(open(guided(false)), ana, t0), { by: ana, at: minutes(4), childLevel: 1 }).occurrence;
    expect(focusedMilliseconds(done, minutes(60))).toBe(4 * 60_000);
    const closed = closeOccurrenceDay(startOccurrence(open(guided(false)), ana, t0), minutes(6));
    expect(focusedMilliseconds(closed, minutes(60))).toBe(6 * 60_000);
  });

  it('uma Tarefa sem tempo não tem relógio', () => {
    expect(occurrenceClock(open({ kind: 'none' }), t0)).toBeNull();
  });
});

describe('tempo mínimo', () => {
  it('CA-001-22: guiada de 20 min com tempo mínimo e 12 min em foco recusa concluir e diz quanto falta', () => {
    const occurrence = startOccurrence(open(guided(true)), ana, t0);
    const attempt = () => completeOccurrence(occurrence, { by: ana, at: minutes(12), childLevel: 1 });
    expect(attempt).toThrow(MinimumTimeNotReachedError);
    expect(attempt).toThrow(expect.objectContaining({ code: 'occurrence.minimum-time-not-reached', remainingSeconds: 8 * 60 }));
    expect(attempt).toThrow('Ainda faltam 8 min');
  });

  it('com tempo mínimo, conclui depois que a duração inteira rodou', () => {
    const occurrence = startOccurrence(open(guided(true)), ana, t0);
    expect(completeOccurrence(occurrence, { by: ana, at: minutes(20), childLevel: 1 }).occurrence.status).toBe('completed');
  });

  it('com tempo mínimo, não dá para concluir direto de Pendente', () => {
    expect(() => completeOccurrence(open(guided(true)), { by: ana, at: t0, childLevel: 1 })).toThrow(MinimumTimeNotReachedError);
  });

  it('CA-001-23: sem tempo mínimo, concluir aos 12 minutos segue a forma de confirmação normal', () => {
    const occurrence = startOccurrence(open(guided(false)), ana, t0);
    const { occurrence: done, credit } = completeOccurrence(occurrence, { by: ana, at: minutes(12), childLevel: 1 });
    expect(done.status).toBe('completed');
    expect(credit).toMatchObject({ seeds: 3 });
  });
});

describe('mais tempo', () => {
  it('quando o relógio chega ao fim, soma 5 minutos', () => {
    const occurrence = startOccurrence(open(guided(false)), ana, t0);
    expect(occurrenceClock(occurrence, minutes(20))?.finished).toBe(true);
    const extended = extendFocus(occurrence, ana, minutes(20));
    expect(occurrenceClock(extended, minutes(20))).toMatchObject({ totalMs: 25 * 60_000, remainingMs: 5 * 60_000, finished: false });
  });

  it('só no fim do relógio, de uma Tarefa guiada que está rodando', () => {
    const occurrence = startOccurrence(open(guided(false)), ana, t0);
    expect(() => extendFocus(occurrence, ana, minutes(10))).toThrow(expect.objectContaining({ code: 'occurrence.clock-not-finished' }));
    expect(() => extendFocus(open(guided(false)), ana, minutes(30))).toThrow(expect.objectContaining({ code: 'occurrence.clock-not-running' }));
    const max = startOccurrence(open({ kind: 'max', limitMinutes: 60 }), ana, t0);
    expect(() => extendFocus(max, ana, minutes(60))).toThrow(expect.objectContaining({ code: 'occurrence.not-guided' }));
  });
});

describe('tempo máximo', () => {
  const max: TaskTiming = { kind: 'max', limitMinutes: 60 };

  it('CA-001-25: com tempo máximo de 60 min, quando o tempo acaba a criança vê o aviso e sai o Alerta, sem crédito', () => {
    const occurrence = startOccurrence(open(max), ana, t0);
    expect(occurrenceClock(occurrence, minutes(59))?.finished).toBe(false);
    expect(occurrenceClock(occurrence, minutes(60))).toMatchObject({ kind: 'max', finished: true, remainingMs: 0 });

    const { occurrence: after, alert } = registerTimeUp(occurrence, minutes(60));
    expect(alert).toEqual({ occurrenceId: occurrence.id, familyId: 'f1', childId: 'ana', taskId: 't1', limitMinutes: 60, at: minutes(60) });
    expect(after.status).toBe('in-progress');
    expect(after.seedsCredited).toBe(false);
    expect(after.history.at(-1)).toMatchObject({ kind: 'time-up', by: null });
    // O Alerta sai uma vez só.
    expect(registerTimeUp(after, minutes(61))).toEqual({ occurrence: after, alert: null });
  });

  it('recusa antes do limite, sem tempo máximo ou com o relógio parado', () => {
    const occurrence = startOccurrence(open(max), ana, t0);
    expect(() => registerTimeUp(occurrence, minutes(30))).toThrow(expect.objectContaining({ code: 'occurrence.time-not-up' }));
    expect(() => registerTimeUp(open(guided(false)), minutes(90))).toThrow(expect.objectContaining({ code: 'occurrence.no-time-limit' }));
    expect(() => registerTimeUp(open(max), minutes(90))).toThrow(expect.objectContaining({ code: 'occurrence.clock-not-running' }));
  });
});
