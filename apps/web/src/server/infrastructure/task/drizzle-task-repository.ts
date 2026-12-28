import type { Task, TaskRepository, TaskRevision } from '@rotininha/core';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { currentDb, inTransaction } from '../db/transaction.ts';
import { tasks } from '../db/schema.ts';

type TaskRow = typeof tasks.$inferSelect;

/**
 * Tarefas no Postgres (ADR-0029). A porta não recebe a Família: o core confere o family_id depois de
 * carregar. Aqui, gravar nunca troca a Tarefa de Família nem de Criança: o mesmo id em outra Família falha.
 */
export class DrizzleTaskRepository implements TaskRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async save(task: Task): Promise<void> {
    await saveTask(currentDb(this.db), task);
  }

  /** Numa transação: "para todas as crianças" e a reordenação gravam tudo ou nada. */
  async saveMany(list: readonly Task[]): Promise<void> {
    if (list.length === 0) return;
    await inTransaction(this.db, async (tx) => {
      for (const task of list) await saveTask(tx, task);
    });
  }

  async findById(id: string): Promise<Task | null> {
    const [row] = await currentDb(this.db).select().from(tasks).where(eq(tasks.id, id));
    return row ? toTask(row) : null;
  }

  async listByChild(childId: string): Promise<Task[]> {
    const rows = await currentDb(this.db)
      .select()
      .from(tasks)
      .where(eq(tasks.childId, childId))
      .orderBy(asc(tasks.position), asc(tasks.id));
    return rows.map(toTask);
  }
}

async function saveTask(
  db: Pick<Database, 'insert'>,
  task: Task,
): Promise<void> {
  const { id, familyId, childId, position, endsFrom } = task;
  const revisions = [...task.revisions];
  const saved = await db
    .insert(tasks)
    .values({ id, familyId, childId, position, endsFrom, revisions })
    .onConflictDoUpdate({
      target: tasks.id,
      set: { position, endsFrom, revisions },
      setWhere: and(
        eq(tasks.familyId, familyId),
        eq(tasks.childId, sql`excluded.child_id`),
      ),
    })
    .returning({ id: tasks.id });
  if (saved.length === 0)
    throw new Error(`A tarefa ${id} não pertence a esta família.`);
}

function toTask(row: TaskRow): Task {
  const [first, ...rest] = row.revisions;
  if (!first) throw new Error(`A tarefa ${row.id} está sem revisões no banco.`);
  const revisions: readonly [TaskRevision, ...TaskRevision[]] = [
    first,
    ...rest,
  ];
  return {
    id: row.id,
    familyId: row.familyId,
    childId: row.childId,
    position: row.position,
    endsFrom: row.endsFrom,
    revisions,
  };
}
