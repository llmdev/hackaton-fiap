import type { CalendarDate, Choice, ChoiceRepository } from '@rotininha/core';
import { and, asc, eq, gte, lte } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { currentDb } from '../db/transaction.ts';
import { children, choices } from '../db/schema.ts';

type ChoiceRow = typeof choices.$inferSelect;

/**
 * Escolhas no Postgres (ADR-0029). A Escolha do core não carrega a Família: o family_id vem da Criança,
 * e gravar de novo só muda a escolha feita, nunca a Família, a Criança ou as Tarefas oferecidas.
 */
export class DrizzleChoiceRepository implements ChoiceRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async save(choice: Choice): Promise<void> {
    const [child] = await currentDb(this.db)
      .select({ familyId: children.familyId })
      .from(children)
      .where(eq(children.id, choice.childId));
    if (!child) throw new Error(`A criança ${choice.childId} não existe.`);
    const { id, childId, date, period, chosenTaskId } = choice;
    const saved = await currentDb(this.db)
      .insert(choices)
      .values({
        id,
        familyId: child.familyId,
        childId,
        date,
        period,
        taskIds: [...choice.taskIds],
        chosenTaskId,
      })
      .onConflictDoUpdate({
        target: choices.id,
        set: { chosenTaskId },
        setWhere: eq(choices.childId, childId),
      })
      .returning({ id: choices.id });
    if (saved.length === 0)
      throw new Error(`A escolha ${id} é de outra criança.`);
  }

  async findById(id: string): Promise<Choice | null> {
    const [row] = await currentDb(this.db)
      .select()
      .from(choices)
      .where(eq(choices.id, id));
    return row ? toChoice(row) : null;
  }

  async listByChild(
    childId: string,
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<Choice[]> {
    const rows = await currentDb(this.db)
      .select()
      .from(choices)
      .where(
        and(
          eq(choices.childId, childId),
          gte(choices.date, from),
          lte(choices.date, to),
        ),
      )
      .orderBy(asc(choices.date), asc(choices.id));
    return rows.map(toChoice);
  }
}

function toChoice({
  id,
  childId,
  date,
  period,
  taskIds,
  chosenTaskId,
}: ChoiceRow): Choice {
  return { id, childId, date, period, taskIds, chosenTaskId };
}
