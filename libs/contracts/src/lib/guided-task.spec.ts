import { guidedTaskResponseSchema } from './guided-task.ts';

const MINUTE_MS = 60 * 1000;

const reading = {
  occurrenceId: 'id-1@2026-12-17',
  taskId: 'id-1',
  date: '2026-12-17',
  title: 'Ler',
  icon: 'book',
  steps: ['Pegar o livro', 'Ler 3 páginas'],
  timing: { kind: 'guided', durationMinutes: 20, minimumTime: true },
  status: 'paused',
  late: false,
  clock: { kind: 'guided', totalMs: 20 * MINUTE_MS, elapsedMs: 8 * MINUTE_MS, remainingMs: 12 * MINUTE_MS, running: false, finished: false },
  serverNow: '2026-12-17T15:00:00.000Z',
};

describe('schema da tarefa guiada', () => {
  it('CA-001-24: a tarefa pausada traz o relógio calculado pelo servidor e a hora do servidor', () => {
    const parsed = guidedTaskResponseSchema.parse(reading);
    expect(parsed.clock?.elapsedMs).toBe(8 * MINUTE_MS);
    expect(parsed.serverNow).toBe('2026-12-17T15:00:00.000Z');
  });

  it('CA-001-25: o relógio do tempo máximo avisa quando acabou; sem tempo, não há relógio', () => {
    const maxClock = { kind: 'max', totalMs: 60 * MINUTE_MS, elapsedMs: 61 * MINUTE_MS, remainingMs: 0, running: true, finished: true };
    expect(guidedTaskResponseSchema.safeParse({ ...reading, timing: { kind: 'max', limitMinutes: 60 }, clock: maxClock }).success).toBe(true);
    expect(guidedTaskResponseSchema.safeParse({ ...reading, timing: { kind: 'none' }, clock: null }).success).toBe(true);
  });

  it('recusa estado desconhecido, relógio negativo e data fora do formato', () => {
    expect(guidedTaskResponseSchema.safeParse({ ...reading, status: 'late' }).success).toBe(false);
    expect(guidedTaskResponseSchema.safeParse({ ...reading, clock: { ...reading.clock, remainingMs: -1 } }).success).toBe(false);
    expect(guidedTaskResponseSchema.safeParse({ ...reading, date: '17/12/2026' }).success).toBe(false);
  });
});
