import type { Child, ChildDirectory, ChildRepository } from '@rotininha/core';
import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { currentDb, inTransaction } from '../db/transaction.ts';
import { children, users } from '../db/schema.ts';

/**
 * Crianças no Postgres, sempre filtradas pelo family_id (ADR-0016). Também responde como ChildDirectory,
 * a visão que a Tarefa usa. Apagar a linha apaga, em cascata, toda tabela que referencia a Criança, e o usuário dela some junto (CA-002-09).
 */
export class DrizzleChildRepository implements ChildRepository, ChildDirectory {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async save(child: Child): Promise<void> {
    const { nickname, birthYear, avatarTone, photoKey } = child;
    const saved = await currentDb(this.db)
      .insert(children)
      .values(child)
      .onConflictDoUpdate({
        target: children.id,
        set: { nickname, birthYear, avatarTone, photoKey },
        setWhere: eq(children.familyId, child.familyId),
      })
      .returning({ id: children.id });
    // O mesmo id em outra Família não sobrescreve nada.
    if (saved.length === 0) throw new Error(`A criança ${child.id} não pertence a esta família.`);
  }

  async findById(familyId: string, childId: string): Promise<Child | null> {
    const [row] = await currentDb(this.db)
      .select()
      .from(children)
      .where(and(eq(children.familyId, familyId), eq(children.id, childId)));
    return row ?? null;
  }

  async listByFamily(familyId: string): Promise<Child[]> {
    return currentDb(this.db).select().from(children).where(eq(children.familyId, familyId)).orderBy(asc(children.createdAt), asc(children.id));
  }

  async delete(familyId: string, childId: string): Promise<void> {
    await inTransaction(this.db, async (tx) => {
      const deleted = await tx
        .delete(children)
        .where(and(eq(children.familyId, familyId), eq(children.id, childId)))
        .returning({ id: children.id });
      // O usuário da Criança no Better Auth tem o mesmo id (ADR-0030); apagá-lo leva as sessões junto.
      if (deleted.length > 0) await tx.delete(users).where(eq(users.id, childId));
    });
  }

  async listChildIds(familyId: string): Promise<string[]> {
    return (await this.listByFamily(familyId)).map((child) => child.id);
  }
}
