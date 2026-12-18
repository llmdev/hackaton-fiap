// Implementações em memória das portas, só para os testes do core (não são exportadas pelo index).
import type { CalendarDate } from '../../domain/shared/calendar-date.ts';
import type { Choice } from '../../domain/task/choice.ts';
import type { Task } from '../../domain/task/task.ts';
import type { Clock } from '../ports/clock.ts';
import type { IdGenerator } from '../ports/id-generator.ts';
import type { ChildDirectory, ChoiceRepository, TaskRepository } from '../task/ports.ts';

export class FixedClock implements Clock {
  constructor(private instant: Date) {}

  now(): Date {
    return this.instant;
  }

  set(instant: Date): void {
    this.instant = instant;
  }
}

export class SequentialIds implements IdGenerator {
  private count = 0;

  constructor(private readonly prefix: string) {}

  next(): string {
    this.count += 1;
    return `${this.prefix}${this.count}`;
  }
}

export class InMemoryTaskRepository implements TaskRepository {
  private readonly items = new Map<string, Task>();

  async save(task: Task): Promise<void> {
    this.items.set(task.id, task);
  }

  async saveMany(tasks: readonly Task[]): Promise<void> {
    for (const task of tasks) this.items.set(task.id, task);
  }

  async findById(id: string): Promise<Task | null> {
    return this.items.get(id) ?? null;
  }

  async listByChild(childId: string): Promise<Task[]> {
    return [...this.items.values()].filter((task) => task.childId === childId);
  }
}

export class InMemoryChoiceRepository implements ChoiceRepository {
  private readonly items = new Map<string, Choice>();

  async save(choice: Choice): Promise<void> {
    this.items.set(choice.id, choice);
  }

  async findById(id: string): Promise<Choice | null> {
    return this.items.get(id) ?? null;
  }

  async listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<Choice[]> {
    return [...this.items.values()].filter((c) => c.childId === childId && c.date >= from && c.date <= to);
  }
}

export class StaticChildDirectory implements ChildDirectory {
  constructor(private readonly families: Record<string, string[]>) {}

  async listChildIds(familyId: string): Promise<string[]> {
    return this.families[familyId] ?? [];
  }
}
