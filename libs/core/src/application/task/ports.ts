import type { CalendarDate } from '../../domain/shared/calendar-date.ts';
import type { Choice } from '../../domain/task/choice.ts';
import type { Task } from '../../domain/task/task.ts';

export interface TaskRepository {
  save(task: Task): Promise<void>;
  saveMany(tasks: readonly Task[]): Promise<void>;
  findById(id: string): Promise<Task | null>;
  /** Todas as Tarefas da criança, inclusive as excluídas (o histórico usa as revisões delas). */
  listByChild(childId: string): Promise<Task[]>;
}

export interface ChoiceRepository {
  save(choice: Choice): Promise<void>;
  findById(id: string): Promise<Choice | null>;
  listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<Choice[]>;
}

/** O que a Tarefa precisa saber da Família: quais Crianças ela tem. */
export interface ChildDirectory {
  listChildIds(familyId: string): Promise<string[]>;
}
