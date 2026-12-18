import type { TaskRepository } from '../../application/task/ports/task-repository.ts';
import type { Task } from '../../domain/task/entities/task.ts';

export class InMemoryTaskRepository implements TaskRepository {
  private readonly tasks = new Map<string, Task>();

  async save(task: Task): Promise<void> {
    this.tasks.set(task.id, task);
  }

  async saveMany(tasks: readonly Task[]): Promise<void> {
    for (const task of tasks) this.tasks.set(task.id, task);
  }

  async findById(id: string): Promise<Task | null> {
    return this.tasks.get(id) ?? null;
  }

  async listByChild(childId: string): Promise<Task[]> {
    return [...this.tasks.values()].filter((task) => task.childId === childId);
  }
}
