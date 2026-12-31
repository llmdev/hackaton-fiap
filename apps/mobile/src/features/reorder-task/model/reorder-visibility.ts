import type { DayItemDto } from '@rotininha/contracts';

export interface ReorderVisibility {
  readonly up: boolean;
  readonly down: boolean;
}

/**
 * Quais setas mostrar para um item do dia. A regra de verdade está no core (o servidor recusa o resto, CA-001-20);
 * aqui só se esconde o que não daria certo: Tarefa sem a permissão, começo e fim do período e vizinho com horário.
 */
export function reorderVisibility(items: readonly DayItemDto[], occurrenceId: string): ReorderVisibility {
  const item = items.find((candidate) => candidate.occurrenceId === occurrenceId);
  if (!item?.canReorder) return { up: false, down: false };
  const period = items.filter((candidate) => candidate.period === item.period);
  const index = period.indexOf(item);
  const movableNeighbor = (neighbor: DayItemDto | undefined) => neighbor !== undefined && neighbor.schedule === null;
  return { up: movableNeighbor(period[index - 1]), down: movableNeighbor(period[index + 1]) };
}
