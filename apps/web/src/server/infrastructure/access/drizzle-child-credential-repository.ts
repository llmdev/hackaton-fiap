import type { ChildCredential, ChildCredentialRepository } from '@rotininha/core';
import { and, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { childCredentials, children } from '../db/schema.ts';

/** Credenciais de acesso das Crianças no Postgres, sempre filtradas pelo family_id (ADR-0016). */
export class DrizzleChildCredentialRepository implements ChildCredentialRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async find(familyId: string, childId: string): Promise<ChildCredential | null> {
    const [row] = await this.db
      .select()
      .from(childCredentials)
      .where(and(eq(childCredentials.familyId, familyId), eq(childCredentials.childId, childId)));
    return row ?? null;
  }

  async listByFamily(familyId: string): Promise<ChildCredential[]> {
    return this.db.select().from(childCredentials).where(eq(childCredentials.familyId, familyId));
  }

  async save(credential: ChildCredential): Promise<void> {
    const { patternHash, failedAttempts, lockedUntil, signInWithoutPattern } = credential;
    const saved = await this.db
      .insert(childCredentials)
      .values(credential)
      .onConflictDoUpdate({
        target: childCredentials.childId,
        set: { patternHash, failedAttempts, lockedUntil, signInWithoutPattern },
        setWhere: eq(childCredentials.familyId, credential.familyId),
      })
      .returning({ childId: childCredentials.childId });
    if (saved.length === 0) throw new Error(`A credencial de ${credential.childId} não pertence a esta família.`);
  }

  async incrementFailedAttempts(familyId: string, childId: string): Promise<number> {
    // Incremento no próprio banco: dois erros ao mesmo tempo somam dois.
    const [row] = await this.db
      .update(childCredentials)
      .set({ failedAttempts: sql`${childCredentials.failedAttempts} + 1` })
      .where(and(eq(childCredentials.familyId, familyId), eq(childCredentials.childId, childId)))
      .returning({ failedAttempts: childCredentials.failedAttempts });
    if (!row) throw new Error(`Credencial de ${childId} não encontrada nesta família.`);
    return row.failedAttempts;
  }

  async findFamilyOfChild(childId: string): Promise<string | null> {
    const [row] = await this.db.select({ familyId: children.familyId }).from(children).where(eq(children.id, childId));
    return row?.familyId ?? null;
  }
}
