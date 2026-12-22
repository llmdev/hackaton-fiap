// Isolamento por família contra o Postgres real (ADR-0016, RN04, RNF02), pela raiz de composição.
import type { Actor, Family } from '@rotininha/core';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './composition.ts';
import { DrizzleChildRepository } from './infrastructure/child/drizzle-child-repository.ts';
import { DrizzleFamilyHistoryRepository } from './infrastructure/family/drizzle-family-history-repository.ts';
import { DrizzleFamilyRepository } from './infrastructure/family/drizzle-family-repository.ts';
import { DrizzleInviteRepository } from './infrastructure/family/drizzle-invite-repository.ts';
import { children } from './infrastructure/db/schema.ts';
import { resetDatabase } from './infrastructure/db/seed.ts';
import { connectTestDatabase, insertUsers, manualClock, queuedCodes, sequentialIds } from './testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const families = new DrizzleFamilyRepository(db);
const history = new DrizzleFamilyHistoryRepository(db);
const invites = new DrizzleInviteRepository(db);
const childDirectory = new DrizzleChildRepository(db);

const ana = { userId: 'ana', name: 'Ana' };
const bruno = { userId: 'bruno', name: 'Bruno' };
const carla = { userId: 'carla', name: 'Carla' };
const guardian = (id: string, family: Family): Actor => ({ role: 'responsavel', id, familyId: family.id });

/** Família A (Ana e Bruno, Criança Lia) e Família B (Carla, Criança Davi). */
async function twoFamilies() {
  const server = createServer(db, {
    clock: manualClock('2027-01-04T12:00:00.000Z'),
    ids: sequentialIds(),
    codes: queuedCodes('AAA234', 'BBB234'),
  });
  const familyA = await server.family.create({ person: ana, name: 'Família A' });
  const invite = await server.family.createInvite(guardian('ana', familyA));
  await server.family.acceptInvite({ person: bruno, code: invite.code });
  const familyB = await server.family.create({ person: carla, name: 'Família B' });
  await db.insert(children).values([
    { id: 'lia', familyId: familyA.id, nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde', createdAt: new Date('2027-01-04T12:00:00.000Z') },
    { id: 'davi', familyId: familyB.id, nickname: 'Davi', birthYear: 2017, avatarTone: 'manha', createdAt: new Date('2027-01-04T12:00:00.000Z') },
  ]);
  return { server, familyA, familyB };
}

beforeEach(async () => {
  await resetDatabase(db);
  await insertUsers(db, 'ana', 'bruno', 'carla');
});

afterAll(async () => {
  await connection.close();
});

describe('isolamento por família no Postgres', () => {
  it('CA-002-08: Responsável da Família A não remove um Responsável da Família B', async () => {
    const { server, familyA, familyB } = await twoFamilies();
    const historyOfB = await history.listByFamily(familyB.id);

    await expect(server.family.removeGuardian(guardian('ana', familyA), 'carla')).rejects.toMatchObject({
      code: 'family.guardian-not-found',
    });

    expect((await families.findById(familyB.id))?.guardians.map((g) => g.id)).toEqual(['carla']);
    expect(await history.listByFamily(familyB.id)).toEqual(historyOfB);
  });

  it('CA-002-08: quem não é Responsável da Família B não cria Convite para ela', async () => {
    const { server, familyB } = await twoFamilies();
    const forged: Actor = { role: 'responsavel', id: 'ana', familyId: familyB.id };

    await expect(server.family.createInvite(forged)).rejects.toMatchObject({ code: 'family.guardian-not-found' });

    expect(await history.listByFamily(familyB.id)).toHaveLength(1);
    expect(await invites.findByCode('BBB234')).toBeNull();
  });

  it('CA-002-08: o histórico lido pela Família A não traz nada da Família B', async () => {
    const { server, familyA, familyB } = await twoFamilies();

    const entries = await server.family.listHistory(guardian('ana', familyA));

    expect(entries.map((entry) => entry.action)).toEqual(['family.created', 'invite.created', 'guardian.joined']);
    expect(entries.every((entry) => entry.familyId === familyA.id)).toBe(true);
    expect((await history.listByFamily(familyB.id)).map((entry) => entry.actor.name)).toEqual(['Carla']);
  });

  it('CA-002-08: as Crianças de uma Família não aparecem na outra', async () => {
    const { familyA, familyB } = await twoFamilies();

    expect(await childDirectory.listChildIds(familyA.id)).toEqual(['lia']);
    expect(await childDirectory.listChildIds(familyB.id)).toEqual(['davi']);
  });

  it('CA-002-08: gravar a Família A não tira um Responsável da Família B', async () => {
    const { familyA, familyB } = await twoFamilies();
    const a = await families.findById(familyA.id);
    if (!a) throw new Error('Família A não encontrada');
    const withCarla: Family = { ...a, guardians: [...a.guardians, { id: 'carla', name: 'Carla', joinedAt: new Date() }] };

    await expect(families.save(withCarla)).rejects.toThrow();

    expect((await families.findById(familyA.id))?.guardians.map((g) => g.id)).toEqual(['ana', 'bruno']);
    expect((await families.findById(familyB.id))?.guardians.map((g) => g.id)).toEqual(['carla']);
  });

  it('CA-002-08: um Convite novo com o código de um Convite da Família A não o sobrescreve', async () => {
    const { familyA, familyB } = await twoFamilies();
    const original = await invites.findByCode('AAA234');

    await expect(
      invites.save({ code: 'AAA234', familyId: familyB.id, createdBy: 'carla', createdAt: new Date(), usedAt: null, usedBy: null }),
    ).rejects.toThrow('já pertence a outro Convite');

    expect(await invites.findByCode('AAA234')).toEqual(original);
    expect(original?.familyId).toBe(familyA.id);
  });
});
