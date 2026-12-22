// Repositórios Drizzle contra o Postgres real: o que os casos de uso esperam das portas.
import type { Family } from '@rotininha/core';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { connectTestDatabase, insertUsers } from '../testing/test-database.ts';
import { DrizzleFamilyHistoryRepository } from './family/drizzle-family-history-repository.ts';
import { DrizzleFamilyRepository } from './family/drizzle-family-repository.ts';
import { DrizzleInviteRepository } from './family/drizzle-invite-repository.ts';
import { DrizzleChildRepository } from './child/drizzle-child-repository.ts';
import { resetDatabase, SEED_GUARDIANS, SEED_OPEN_INVITE, seedDatabase } from './db/seed.ts';

const connection = connectTestDatabase();
const { db } = connection;
const families = new DrizzleFamilyRepository(db);
const invites = new DrizzleInviteRepository(db);
const history = new DrizzleFamilyHistoryRepository(db);

const t0 = new Date('2027-01-04T12:00:00.000Z');
const t1 = new Date('2027-01-05T12:00:00.000Z');

const family: Family = {
  id: 'fam-1',
  name: 'Família Silva',
  photoUrl: null,
  createdAt: t0,
  guardians: [{ id: 'ana', name: 'Ana', joinedAt: t0 }],
};

beforeEach(async () => {
  await resetDatabase(db);
  await insertUsers(db, 'ana', 'bruno');
});

afterAll(async () => {
  await connection.close();
});

describe('DrizzleFamilyRepository', () => {
  it('grava e lê a Família com os Responsáveis, também pelo id do Responsável', async () => {
    await families.save(family);
    await families.save({ ...family, name: 'Família Silva Souza', guardians: [...family.guardians, { id: 'bruno', name: 'Bruno', joinedAt: t1 }] });

    const saved = await families.findById('fam-1');
    expect(saved).toEqual({ ...family, name: 'Família Silva Souza', guardians: [...family.guardians, { id: 'bruno', name: 'Bruno', joinedAt: t1 }] });
    expect(await families.findByGuardianId('bruno')).toEqual(saved);
    expect(await families.findByGuardianId('ninguem')).toBeNull();
    expect(await families.findById('outra')).toBeNull();
  });

  it('remove da Família o Responsável que saiu da lista', async () => {
    await families.save({ ...family, guardians: [...family.guardians, { id: 'bruno', name: 'Bruno', joinedAt: t1 }] });

    await families.save(family);

    expect((await families.findById('fam-1'))?.guardians.map((g) => g.id)).toEqual(['ana']);
    expect(await families.findByGuardianId('bruno')).toBeNull();
  });
});

describe('DrizzleInviteRepository', () => {
  it('grava o Convite e depois o uso dele', async () => {
    await families.save(family);
    const invite = { code: 'ABC234', familyId: 'fam-1', createdBy: 'ana', createdAt: t0, usedAt: null, usedBy: null };

    await invites.save(invite);
    await invites.save({ ...invite, usedAt: t1, usedBy: 'bruno' });

    expect(await invites.findByCode('ABC234')).toEqual({ ...invite, usedAt: t1, usedBy: 'bruno' });
    expect(await invites.findByCode('ZZZ999')).toBeNull();
  });
});

describe('DrizzleFamilyHistoryRepository', () => {
  it('devolve as entradas na ordem de gravação, com o assunto quando houver', async () => {
    await families.save(family);
    const base = { familyId: 'fam-1', occurredAt: t0, actor: { id: 'ana', role: 'responsavel' as const, name: 'Ana' } };
    await history.append({ ...base, id: 'h2', action: 'family.created', subject: null });
    await history.append({ ...base, id: 'h1', action: 'guardian.removed', subject: { id: 'bruno', name: 'Bruno' } });

    expect(await history.listByFamily('fam-1')).toEqual([
      { ...base, id: 'h2', action: 'family.created', subject: null },
      { ...base, id: 'h1', action: 'guardian.removed', subject: { id: 'bruno', name: 'Bruno' } },
    ]);
  });
});

describe('seed', () => {
  it('cria as duas Famílias de exemplo, com Convite aberto e Crianças, e pode rodar de novo', async () => {
    await seedDatabase(db);
    const { silvaFamilyId, souzaFamilyId } = await seedDatabase(db);

    const silva = await families.findById(silvaFamilyId);
    expect(silva?.guardians.map((g) => g.name)).toEqual([SEED_GUARDIANS.ana.name, SEED_GUARDIANS.bruno.name]);
    expect((await invites.findByCode(SEED_OPEN_INVITE))?.usedAt).toBeNull();
    expect(await new DrizzleChildRepository(db).listChildIds(silvaFamilyId)).toEqual(['seed-lia', 'seed-theo']);
    expect(await new DrizzleChildRepository(db).listChildIds(souzaFamilyId)).toEqual(['seed-davi']);
  });
});
