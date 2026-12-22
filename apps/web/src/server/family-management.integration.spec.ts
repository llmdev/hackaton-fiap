import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Actor } from '@rotininha/core';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './composition.ts';
import { familyPhotoResponse } from './http/family-photo.ts';
import { resetDatabase } from './infrastructure/db/seed.ts';
import { LocalFileStorage } from './infrastructure/storage/local-file-storage.ts';
import { connectTestDatabase, insertUsers, manualClock, queuedCodes, sequentialIds } from './testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0]);
let uploads: string;

const guardian = (id: string, familyId: string): Actor => ({ role: 'responsavel', id, familyId });

/** Família A com Ana e Bruno (que entrou por Convite) e Família B com Carla. */
async function setup() {
  const clock = manualClock('2027-01-04T12:00:00.000Z');
  const server = createServer(db, { clock, ids: sequentialIds(), codes: queuedCodes('AAA234'), files: new LocalFileStorage(uploads) });
  const familyA = await server.family.create({ person: { userId: 'ana', name: 'Ana' }, name: 'Família A' });
  const familyB = await server.family.create({ person: { userId: 'carla', name: 'Carla' }, name: 'Família B' });
  const ana = guardian('ana', familyA.id);
  const invite = await server.family.createInvite(ana);
  clock.advance(60_000);
  await server.family.acceptInvite({ person: { userId: 'bruno', name: 'Bruno' }, code: invite.code });
  clock.advance(60_000);
  return { server, ana, bruno: guardian('bruno', familyA.id), carla: guardian('carla', familyB.id) };
}

async function filesLeft(): Promise<string[]> {
  const entries = await readdir(uploads, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

beforeEach(async () => {
  await resetDatabase(db);
  await insertUsers(db, 'ana', 'bruno', 'carla');
  uploads = await mkdtemp(join(tmpdir(), 'rotininha-uploads-'));
});

afterEach(async () => {
  await rm(uploads, { recursive: true, force: true });
});

afterAll(async () => {
  await connection.close();
});

describe('gestão da Família no Postgres', () => {
  it('renomeia, troca a foto e registra a edição no histórico', async () => {
    const { server, ana, bruno } = await setup();
    const first = await server.family.update(ana, { name: 'Casa da Vó', photo: png() });
    const second = await server.family.update(bruno, { name: 'Casa da Vó', photo: png() });

    expect(second.photoKey).not.toBe(first.photoKey);
    expect((await filesLeft()).filter((name) => !name.endsWith('.type'))).toHaveLength(1);
    expect((await server.family.readPhoto(ana))?.contentType).toBe('image/png');

    const history = await server.family.listHistory(bruno);
    expect(history.filter((entry) => entry.action === 'family.updated')).toEqual([
      expect.objectContaining({ actor: expect.objectContaining({ id: 'ana', name: 'Ana' }), subject: { id: ana.familyId, name: 'Casa da Vó' } }),
      expect.objectContaining({ actor: expect.objectContaining({ id: 'bruno', name: 'Bruno' }), subject: { id: ana.familyId, name: 'Casa da Vó' } }),
    ]);

    await server.family.update(ana, { name: 'Casa da Vó', removePhoto: true });
    expect(await filesLeft()).toEqual([]);
    expect(await server.family.readPhoto(ana)).toBeNull();
  });

  it('CA-002-08: outra Família não vê a foto nem altera a Família A', async () => {
    const { server, ana, carla } = await setup();
    await server.family.update(ana, { name: 'Família A', photo: png() });

    expect(await server.family.readPhoto(carla)).toBeNull();
    expect((await familyPhotoResponse(server, carla)).status).toBe(404);
    expect((await familyPhotoResponse(server, ana)).status).toBe(200);
    await expect(server.family.update(guardian('carla', ana.familyId), { name: 'Invadida' })).rejects.toMatchObject({
      code: 'family.guardian-not-found',
    });
    await expect(server.family.removeGuardian(carla, 'bruno')).rejects.toMatchObject({ code: 'family.guardian-not-found' });
    const history = await server.family.listHistory(ana);
    expect(history.map((entry) => entry.action)).toEqual(['family.created', 'invite.created', 'guardian.joined', 'family.updated']);
  });

  it('CA-002-05: remove outro Responsável, mas nunca o último', async () => {
    const { server, ana } = await setup();
    const family = await server.family.removeGuardian(ana, 'bruno');

    expect(family.guardians.map((member) => member.id)).toEqual(['ana']);
    await expect(server.family.removeGuardian(ana, 'ana')).rejects.toMatchObject({ code: 'family.last-guardian' });
  });

  it('CA-002-06: depois de sair, as ações de quem foi removido continuam com o nome dele', async () => {
    const { server, ana, bruno } = await setup();
    await server.family.update(bruno, { name: 'Família do Bruno' });
    await server.family.removeGuardian(ana, 'bruno');

    const history = await server.family.listHistory(ana);
    expect(history.filter((entry) => entry.actor.id === 'bruno')).toEqual([
      expect.objectContaining({ action: 'guardian.joined', actor: expect.objectContaining({ name: 'Bruno' }) }),
      expect.objectContaining({ action: 'family.updated', actor: expect.objectContaining({ name: 'Bruno' }) }),
    ]);
    expect(history.at(-1)).toMatchObject({ action: 'guardian.removed', actor: { id: 'ana', name: 'Ana' }, subject: { id: 'bruno', name: 'Bruno' } });
  });
});
