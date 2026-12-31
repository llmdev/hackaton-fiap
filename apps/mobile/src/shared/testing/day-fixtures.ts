// Dados de exemplo do "Meu dia" para os testes de componente do mobile. Só usado em testes.
import type { DayItemDto, MyDayResponse } from '@rotininha/contracts';

export function dayItem(id: string, overrides: Partial<DayItemDto> = {}): DayItemDto {
  return {
    occurrenceId: `${id}@2027-01-04`,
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
  };
}

export function myDay(overrides: Partial<MyDayResponse> = {}): MyDayResponse {
  return {
    date: '2027-01-04' as MyDayResponse['date'],
    currentPeriod: 'afternoon',
    items: [],
    featuredOccurrenceId: null,
    pendingChoices: [],
    seedBalance: 0,
    ...overrides,
  };
}
