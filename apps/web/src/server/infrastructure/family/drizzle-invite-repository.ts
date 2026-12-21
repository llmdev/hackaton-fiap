import type { Invite, InviteRepository } from '@rotininha/core';
import { eq, sql } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { invites } from '../db/schema.ts';

/**
 * Convites no Postgres. A busca é pelo código, sem família, porque quem aceita ainda não é da Família
 * (o caso de uso confere o resto). Gravar só altera o uso de um Convite já existente da mesma Família.
 */
export class DrizzleInviteRepository implements InviteRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async findByCode(code: string): Promise<Invite | null> {
    const [row] = await this.db.select().from(invites).where(eq(invites.code, code));
    return row ?? null;
  }

  async save(invite: Invite): Promise<void> {
    const saved = await this.db
      .insert(invites)
      .values(invite)
      .onConflictDoUpdate({
        target: invites.code,
        set: { usedAt: invite.usedAt, usedBy: invite.usedBy },
        // Um código novo igual ao de outro Convite não sobrescreve nada: a gravação falha abaixo.
        setWhere: sql`${invites.familyId} = excluded.family_id and ${invites.createdAt} = excluded.created_at`,
      })
      .returning({ code: invites.code });
    if (saved.length === 0) {
      throw new Error(`O código de convite ${invite.code} já pertence a outro Convite.`);
    }
  }
}
