import type { ChildCredential, ChildCredentialRepository } from '@rotininha/core';
import { and, eq, isNull, lte, or, sql } from 'drizzle-orm';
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

  // Os três métodos abaixo são um só UPDATE condicional cada: o banco decide, sem ler antes e gravar
  // depois, então pedidos simultâneos não furam o limite de tentativas (ADR-0028).

  async reserveAttempt(familyId: string, childId: string, now: Date): Promise<number | null> {
    const [row] = await this.db
      .update(childCredentials)
      .set({ failedAttempts: sql`${childCredentials.failedAttempts} + 1` })
      .where(and(this.of(familyId, childId), unpaused(now)))
      .returning({ failedAttempts: childCredentials.failedAttempts });
    return row?.failedAttempts ?? null;
  }

  async clearAttempts(familyId: string, childId: string, attempt: number, now: Date): Promise<void> {
    await this.db
      .update(childCredentials)
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(and(this.of(familyId, childId), eq(childCredentials.failedAttempts, attempt), unpaused(now)));
  }

  async pauseIfUnpaused(familyId: string, childId: string, lockedUntil: Date, now: Date): Promise<{ lockedUntil: Date; paused: boolean }> {
    const [paused] = await this.db
      .update(childCredentials)
      .set({ failedAttempts: 0, lockedUntil })
      .where(and(this.of(familyId, childId), unpaused(now)))
      .returning({ lockedUntil: childCredentials.lockedUntil });
    if (paused) return { lockedUntil, paused: true };
    const current = await this.find(familyId, childId);
    if (!current?.lockedUntil) throw new Error(`Credencial de ${childId} não encontrada nesta família.`);
    return { lockedUntil: current.lockedUntil, paused: false };
  }

  private of(familyId: string, childId: string) {
    return and(eq(childCredentials.familyId, familyId), eq(childCredentials.childId, childId));
  }

  async findFamilyOfChild(childId: string): Promise<string | null> {
    const [row] = await this.db.select({ familyId: children.familyId }).from(children).where(eq(children.id, childId));
    return row?.familyId ?? null;
  }
}

/** Login não pausado em `now`: sem pausa, ou com a pausa já vencida. */
function unpaused(now: Date) {
  return or(isNull(childCredentials.lockedUntil), lte(childCredentials.lockedUntil, now));
}
