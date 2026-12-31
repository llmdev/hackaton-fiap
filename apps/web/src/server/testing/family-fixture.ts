// Famílias e crianças mínimas gravadas direto no banco, para testes de adaptador que não passam pelos casos de uso.
import type { Database } from '../infrastructure/db/client.ts';
import { children, families } from '../infrastructure/db/schema.ts';

const createdAt = new Date('2027-01-04T12:00:00.000Z');

/** Grava cada Família com as crianças indicadas: `{ silva: ['lia', 'theo'], souza: ['davi'] }`. */
export async function insertFamilies(db: Database, layout: Readonly<Record<string, readonly string[]>>): Promise<void> {
  const familyIds = Object.keys(layout);
  await db.insert(families).values(familyIds.map((id) => ({ id, name: `Família ${id}`, createdAt })));
  const rows = familyIds.flatMap((familyId) =>
    (layout[familyId] ?? []).map((id) => ({ id, familyId, nickname: id, birthYear: 2018, avatarTone: 'manha' as const, createdAt })),
  );
  if (rows.length > 0) await db.insert(children).values(rows);
}
