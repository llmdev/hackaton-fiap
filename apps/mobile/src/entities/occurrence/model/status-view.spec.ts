import { describe, expect, it } from 'vitest';
import { scheduleLabel, seedsLabel, statusViews, taskIcon } from './status-view.ts';

describe('etiquetas do item do dia', () => {
  it('"Atrasada" aparece junto do estado, sem trocá-lo', () => {
    expect(statusViews({ status: 'pending', late: true })).toEqual([
      { label: 'Para fazer', tone: 'pending' },
      { label: 'Atrasada', tone: 'late' },
    ]);
    expect(statusViews({ status: 'confirmed', late: false })).toEqual([{ label: 'Feita', tone: 'done' }]);
  });

  it('Não realizada é neutra, sem falar em perda', () => {
    expect(statusViews({ status: 'not-done', late: false })[0]?.label).toBe('Fica para outro dia');
  });

  it('ícone fora do DS vira estrela; horário e sementes no texto da criança', () => {
    expect(taskIcon('escola')).toBe('escola');
    expect(taskIcon('desconhecido')).toBe('estrela');
    expect(scheduleLabel({ start: '07:30', end: '07:45' })).toBe('07:30 às 07:45');
    expect(scheduleLabel(null)).toBeNull();
    expect([seedsLabel(1), seedsLabel(3)]).toEqual(['1 semente', '3 sementes']);
  });
});
