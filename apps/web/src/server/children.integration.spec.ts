import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Actor } from '@rotininha/core';
import { sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './composition.ts';
import { DrizzleChildRepository } from './infrastructure/child/drizzle-child-repository.ts';
import { resetDatabase } from './infrastructure/db/seed.ts';
import { LocalFileStorage } from './infrastructure/storage/local-file-storage.ts';
import { connectTestDatabase, insertUsers, manualClock, queuedCodes, selectRows, sequentialIds } from './testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const repository = new DrizzleChildRepository(db);
const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0]);
const lia = { nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde' } as const;
let uploads: string;

const guardian = (id: string, familyId: string): Actor => ({ role: 'responsavel', id, familyId });

async function setup() {
  const server = createServer(db, {
    clock: manualClock('2027-01-04T12:00:00.000Z'),
    ids: sequentialIds(),
    codes: queuedCodes('AAA234'),
    files: new LocalFileStorage(uploads),
  });
  const familyA = await server.family.create({ person: { userId: 'ana', name: 'Ana' }, name: 'Família A' });
  const familyB = await server.family.create({ person: { userId: 'carla', name: 'Carla' }, name: 'Família B' });
  return { server, ana: guardian('ana', familyA.id), carla: guardian('carla', familyB.id) };
}

async function filesLeft(): Promise<string[]> {
  const entries = await readdir(uploads, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

beforeEach(async () => {
  await resetDatabase(db);
  await insertUsers(db, 'ana', 'carla');
  uploads = await mkdtemp(join(tmpdir(), 'rotininha-uploads-'));
});

afterEach(async () => {
  await rm(uploads, { recursive: true, force: true });
});

afterAll(async () => {
  await connection.close();
});

describe('cadastro de Crianças no Postgres', () => {
  it('cadastra com foto, edita e lista só na própria Família', async () => {
    const { server, ana, carla } = await setup();
    const child = await server.children.add(ana, { ...lia, photo: png() });
    await server.children.update(ana, child.id, { nickname: 'Liazinha', birthYear: 2019, avatarTone: 'noite' });

    expect(await server.children.list(ana)).toEqual([
      expect.objectContaining({ id: child.id, nickname: 'Liazinha', birthYear: 2019, avatarTone: 'noite', photoKey: child.photoKey }),
    ]);
    expect(await server.children.list(carla)).toEqual([]);
    expect((await server.children.readPhoto(ana, child.id))?.contentType).toBe('image/png');
  });

  it('CA-002-08: outra Família não lê a foto, não edita e não exclui a Criança', async () => {
    const { server, ana, carla } = await setup();
    const child = await server.children.add(ana, { ...lia, photo: png() });
    const refused = { code: 'child.not-in-family' };

    await expect(server.children.readPhoto(carla, child.id)).rejects.toMatchObject(refused);
    await expect(server.children.update(carla, child.id, lia)).rejects.toMatchObject(refused);
    await expect(server.children.delete(carla, child.id, 'Lia')).rejects.toMatchObject(refused);
    await expect(repository.save({ ...child, familyId: carla.familyId, nickname: 'Outra' })).rejects.toThrow();
    expect((await repository.findById(ana.familyId, child.id))?.nickname).toBe('Lia');
  });

  it('CA-002-09: a exclusão confirmada apaga a linha da Criança e a foto dela', async () => {
    const { server, ana } = await setup();
    const child = await server.children.add(ana, { ...lia, photo: png() });
    const theo = await server.children.add(ana, { ...lia, nickname: 'Theo' });
    expect(await filesLeft()).not.toEqual([]);

    await server.children.delete(ana, child.id, 'lia');

    const rows = await selectRows<{ id: string }>(db, sql`select id from children where id = ${child.id}`);
    expect(rows).toEqual([]);
    expect(await repository.listChildIds(ana.familyId)).toEqual([theo.id]);
    expect(await filesLeft()).toEqual([]);
  });

  it('CA-002-09: toda tabela com dados de uma Criança some junto com ela (chave estrangeira em cascata)', async () => {
    // Sensor para as tabelas que ainda vão chegar (Tarefas, Ocorrências, sementes…): uma coluna child_id
    // sem chave estrangeira para children com ON DELETE CASCADE deixaria dados depois da exclusão.
    const columns = await selectRows<{ table_name: string }>(db, sql`
      select c.table_name from information_schema.columns c
      where c.table_schema = 'public' and c.column_name = 'child_id'`);
    const cascades = await selectRows<{ table_name: string }>(db, sql`
      select tc.table_name from information_schema.table_constraints tc
      join information_schema.key_column_usage kcu on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
      join information_schema.constraint_column_usage ccu on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema
      join information_schema.referential_constraints rc on rc.constraint_name = tc.constraint_name and rc.constraint_schema = tc.table_schema
      where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'
        and kcu.column_name = 'child_id' and ccu.table_name = 'children' and ccu.column_name = 'id' and rc.delete_rule = 'CASCADE'`);

    const withCascade = new Set(cascades.map((row) => row.table_name));
    expect(columns.map((row) => row.table_name).filter((table) => !withCascade.has(table))).toEqual([]);
  });
});
