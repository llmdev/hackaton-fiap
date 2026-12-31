import { describe, expect, it } from 'vitest';
import type { DayItemDto } from '@rotininha/contracts';
import { reorderVisibility } from './reorder-visibility.ts';

const item = (id: string, overrides: Partial<DayItemDto> = {}): DayItemDto => ({
  occurrenceId: id,
  taskId: id,
  period: 'afternoon',
  position: 0,
  title: id,
  icon: 'estrela',
  skill: 'home',
  seeds: 2,
  steps: [],
  schedule: null,
  timing: { kind: 'none' },
  status: 'pending',
  late: false,
  canReorder: false,
  reviewComment: null,
  ...overrides,
});

describe('setas de subir e descer', () => {
  const items = [
    item('escola', { schedule: { start: '13:00', end: '14:00' } }),
    item('bike', { canReorder: true }),
    item('ler'),
    item('jantar', { period: 'evening', canReorder: true }),
  ];

  it('CA-001-20: Tarefa sem a permissão não tem setas; vizinho com horário não deixa subir', () => {
    expect(reorderVisibility(items, 'ler')).toEqual({ up: false, down: false });
    expect(reorderVisibility(items, 'bike')).toEqual({ up: false, down: true });
  });

  it('não passa do começo nem do fim do período', () => {
    expect(reorderVisibility(items, 'jantar')).toEqual({ up: false, down: false });
  });
});
