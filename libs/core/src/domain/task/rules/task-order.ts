import { DomainError } from '../../shared/domain-error.ts';
import { currentDefinition, type Task, withPosition } from '../entities/task.ts';

/** Papel de quem reordena; os mesmos valores de `Actor.role`. */
export type ReorderRole = 'responsavel' | 'crianca';

/**
 * Tarefas com horário ficam fixas na linha do tempo, para todos.
 * A criança só muda a ordem das Tarefas sem horário que têm a permissão "a criança pode mudar a ordem".
 */
export function assertCanReorder(task: Task, role: ReorderRole): void {
  const definition = currentDefinition(task);
  if (definition.schedule !== null) {
    throw new DomainError('task.reorder-scheduled', 'Tarefas com horário ficam fixas na linha do tempo.');
  }
  if (role === 'crianca' && !definition.childCanReorder) {
    throw new DomainError('task.reorder-not-allowed', 'A ordem desta tarefa foi combinada com quem cuida de você.');
  }
}

/**
 * Move uma Tarefa para `toIndex` dentro da lista de Tarefas de um período (já na ordem atual)
 * e devolve todas com as posições renumeradas a partir de 0.
 */
export function moveTask(tasksInPeriod: readonly Task[], taskId: string, toIndex: number, role: ReorderRole): Task[] {
  const ordered = [...tasksInPeriod].sort((a, b) => a.position - b.position);
  const fromIndex = ordered.findIndex((task) => task.id === taskId);
  const moving = ordered[fromIndex];
  if (!moving) throw new DomainError('task.not-found', 'Tarefa não encontrada neste período.');
  assertCanReorder(moving, role);
  if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex >= ordered.length) {
    throw new DomainError('task.position-invalid', 'Posição fora da lista de tarefas do período.');
  }
  ordered.splice(fromIndex, 1);
  ordered.splice(toIndex, 0, moving);
  return ordered.map((task, index) => withPosition(task, index));
}
