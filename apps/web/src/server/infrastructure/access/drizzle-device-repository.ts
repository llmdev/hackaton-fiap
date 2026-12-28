import { createHash } from 'node:crypto';
import type { DeviceRepository, LinkedDevice } from '@rotininha/core';
import { eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { linkedDevices } from '../db/schema.ts';

/** SHA-256 do token do aparelho: o token tem 256 bits aleatórios, então não precisa de salt nem de scrypt. */
export function hashDeviceToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Aparelhos vinculados no Postgres (ADR-0030). O token entra só para gravar e buscar; a tabela guarda o hash.
 * Atualizar só mexe no fim do vínculo (revoked_at) de um aparelho da mesma Família.
 */
export class DrizzleDeviceRepository implements DeviceRepository {
  private readonly db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async save(device: LinkedDevice, token?: string): Promise<void> {
    if (token) {
      await this.db.insert(linkedDevices).values({ ...device, tokenHash: hashDeviceToken(token) });
      return;
    }
    const saved = await this.db
      .update(linkedDevices)
      .set({ revokedAt: device.revokedAt })
      .where(eq(linkedDevices.id, device.id))
      .returning({ familyId: linkedDevices.familyId });
    if (saved[0]?.familyId !== device.familyId) throw new Error(`O aparelho ${device.id} não pertence a esta família.`);
  }

  async findByToken(token: string): Promise<LinkedDevice | null> {
    const [row] = await this.db.select().from(linkedDevices).where(eq(linkedDevices.tokenHash, hashDeviceToken(token)));
    if (!row) return null;
    const { tokenHash: _hash, ...device } = row;
    return device;
  }
}
