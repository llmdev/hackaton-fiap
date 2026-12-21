import type { ChildDirectory } from '@rotininha/core';
import { asc, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { children } from '../db/schema.ts';

/** Crianças de uma Família, filtradas pelo family_id. */
export class DrizzleChildDirectory implements ChildDirectory {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async listChildIds(familyId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: children.id })
      .from(children)
      .where(eq(children.familyId, familyId))
      .orderBy(asc(children.createdAt), asc(children.id));
    return rows.map((row) => row.id);
  }
}
