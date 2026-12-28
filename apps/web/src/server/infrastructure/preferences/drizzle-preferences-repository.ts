import type { AccessibilityPreferences, PreferencesRepository } from '@rotininha/core';
import { and, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { childPreferences } from '../db/schema.ts';

/** Preferências de acessibilidade no Postgres, sempre filtradas pelo family_id (ADR-0016, ADR-0033). */
export class DrizzlePreferencesRepository implements PreferencesRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async find(familyId: string, childId: string): Promise<AccessibilityPreferences | null> {
    const [row] = await this.db
      .select()
      .from(childPreferences)
      .where(and(eq(childPreferences.familyId, familyId), eq(childPreferences.childId, childId)));
    if (!row) return null;
    const { fontSize, contrast, colorMode, palette, dyslexiaFont, simpleMode, reducedMotion, sound } = row;
    return { fontSize, contrast, colorMode, palette, dyslexiaFont, simpleMode, reducedMotion, sound };
  }

  /** Upsert que só regrava a linha da mesma Família: a Criança de outra Família nunca é sobrescrita. */
  async save(familyId: string, childId: string, preferences: AccessibilityPreferences): Promise<void> {
    const values = { ...preferences, updatedAt: new Date() };
    const saved = await this.db
      .insert(childPreferences)
      .values({ childId, familyId, ...values })
      .onConflictDoUpdate({ target: childPreferences.childId, set: values, setWhere: eq(childPreferences.familyId, familyId) })
      .returning({ childId: childPreferences.childId });
    if (saved.length === 0) throw new Error(`As preferências de ${childId} não pertencem a esta família.`);
  }
}
