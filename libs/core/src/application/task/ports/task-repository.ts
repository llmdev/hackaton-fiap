import type { Task } from '../../../domain/task/entities/task.ts';

export interface TaskRepository {
  save(task: Task): Promise<void>;
  saveMany(tasks: readonly Task[]): Promise<void>;
  findById(id: string): Promise<Task | null>;
  /** Todas as Tarefas da criança, inclusive as excluídas (o histórico usa as revisões delas). */
  listByChild(childId: string): Promise<Task[]>;
}
