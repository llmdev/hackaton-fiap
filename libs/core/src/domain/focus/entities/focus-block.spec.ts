import { calendarDate } from '../../shared/calendar-date.ts';
import { countDoneBlocks, endFocusBlock, type FocusBlock, focusBlockOptions, startFocusBlock } from './focus-block.ts';

const t0 = new Date('2026-12-17T10:00:00-03:00');
const minutes = (from: Date, n: number): Date => new Date(from.getTime() + n * 60 * 1000);

function block(id: string, size: number, at = t0, age = 8): FocusBlock {
  return startFocusBlock({ id, familyId: 'f1', childId: 'ana', age, minutes: size, at });
}

describe('Bloco de foco', () => {
  it('oferece 3 tamanhos conforme a idade', () => {
    expect(focusBlockOptions(6)).toEqual([5, 10, 15]);
    expect(focusBlockOptions(9)).toEqual([5, 10, 15]);
    expect(focusBlockOptions(10)).toEqual([10, 15, 25]);
    expect(focusBlockOptions(13)).toEqual([10, 15, 25]);
    expect(focusBlockOptions(14)).toEqual([15, 25, 40]);
  });

  it('recusa um tamanho que não é da idade', () => {
    expect(() => block('b1', 40, t0, 8)).toThrow(expect.objectContaining({ code: 'focus.block-size-invalid' }));
    expect(block('b1', 40, t0, 15)).toMatchObject({ status: 'running', minutes: 40, endedAt: null });
  });

  it('conta como feito quando o relógio rodou inteiro; terminar de novo não muda nada', () => {
    const done = endFocusBlock(block('b1', 15), minutes(t0, 15));
    expect(done.status).toBe('done');
    expect(endFocusBlock(done, minutes(t0, 30))).toBe(done);
  });

  it('CA-001-26: uma Sessão de foco de 15 min interrompida aos 10 não conta como bloco feito', () => {
    const interrupted = endFocusBlock(block('b1', 15), minutes(t0, 10));
    expect(interrupted.status).toBe('interrupted');
    expect(countDoneBlocks([interrupted], calendarDate('2026-12-17'))).toBe(0);
  });

  it('CA-001-27: 3 blocos feitos ontem, à meia-noite de America/Sao_Paulo a contagem do dia volta a 0', () => {
    const yesterday = calendarDate('2026-12-17');
    const blocks = [0, 20, 40].map((offset, i) => endFocusBlock(block(`b${i}`, 15, minutes(t0, offset)), minutes(t0, offset + 15)));
    expect(countDoneBlocks(blocks, yesterday)).toBe(3);
    expect(countDoneBlocks(blocks, calendarDate('2026-12-18'))).toBe(0);
  });

  it('o bloco conta no dia em que terminou', () => {
    const late = block('b1', 10, new Date('2026-12-17T23:55:00-03:00'));
    const done = endFocusBlock(late, new Date('2026-12-18T00:05:00-03:00'));
    expect(countDoneBlocks([done], calendarDate('2026-12-17'))).toBe(0);
    expect(countDoneBlocks([done], calendarDate('2026-12-18'))).toBe(1);
  });
});
