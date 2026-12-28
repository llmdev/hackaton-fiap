import type { Family, FamilyRepository } from '@rotininha/core';
import { and, asc, eq, notInArray } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { currentDb, inTransaction } from '../db/transaction.ts';
import { families, guardians } from '../db/schema.ts';

/** Família e Responsáveis no Postgres. Toda leitura e escrita de Responsáveis é filtrada pelo family_id. */
export class DrizzleFamilyRepository implements FamilyRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async findById(familyId: string): Promise<Family | null> {
    const db = currentDb(this.db);
    const [family] = await db.select().from(families).where(eq(families.id, familyId));
    if (!family) return null;
    const members = await db
      .select()
      .from(guardians)
      .where(eq(guardians.familyId, familyId))
      .orderBy(asc(guardians.joinedAt), asc(guardians.userId));
    return {
      id: family.id,
      name: family.name,
      photoKey: family.photoKey,
      createdAt: family.createdAt,
      guardians: members.map((guardian) => ({ id: guardian.userId, name: guardian.name, joinedAt: guardian.joinedAt })),
    };
  }

  async findByGuardianId(guardianId: string): Promise<Family | null> {
    const [membership] = await currentDb(this.db)
      .select({ familyId: guardians.familyId })
      .from(guardians)
      .where(eq(guardians.userId, guardianId));
    return membership ? this.findById(membership.familyId) : null;
  }

  /**
   * Grava a Família e sincroniza os Responsáveis dela numa transação. Remove só Responsáveis desta
   * Família; um Responsável que já é de outra Família viola a chave primária e a gravação falha inteira.
   */
  async save(family: Family): Promise<void> {
    await inTransaction(this.db, async (tx) => {
      await tx
        .insert(families)
        .values({ id: family.id, name: family.name, photoKey: family.photoKey, createdAt: family.createdAt })
        .onConflictDoUpdate({ target: families.id, set: { name: family.name, photoKey: family.photoKey } });

      const ids = family.guardians.map((guardian) => guardian.id);
      await tx
        .delete(guardians)
        .where(and(eq(guardians.familyId, family.id), ids.length > 0 ? notInArray(guardians.userId, ids) : undefined));

      const current = await tx
        .select({ userId: guardians.userId })
        .from(guardians)
        .where(eq(guardians.familyId, family.id));
      const known = new Set(current.map((row) => row.userId));
      const added = family.guardians.filter((guardian) => !known.has(guardian.id));
      if (added.length > 0) {
        await tx.insert(guardians).values(
          added.map((guardian) => ({
            userId: guardian.id,
            familyId: family.id,
            name: guardian.name,
            joinedAt: guardian.joinedAt,
          })),
        );
      }
    });
  }
}
