// Repositórios Drizzle contra o Postgres real: o que os casos de uso esperam das portas.
import { calendarDate, type Achievement, type ExchangeRequest, type Family } from '@rotininha/core';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { insertFamilies } from '../testing/family-fixture.ts';
import { connectTestDatabase, insertUsers } from '../testing/test-database.ts';
import { DrizzleFamilyHistoryRepository } from './family/drizzle-family-history-repository.ts';
import { DrizzleFamilyRepository } from './family/drizzle-family-repository.ts';
import { DrizzleInviteRepository } from './family/drizzle-invite-repository.ts';
import { DrizzleChildRepository } from './child/drizzle-child-repository.ts';
import { resetDatabase, SEED_GUARDIANS, SEED_OPEN_INVITE, seedDatabase } from './db/seed.ts';
import { DrizzleAchievementRepository } from './progress/drizzle-achievement-repository.ts';
import { DrizzleSkillDayRepository } from './progress/drizzle-skill-day-repository.ts';
import { DrizzleExchangeRequestRepository } from './rewards/drizzle-exchange-request-repository.ts';
import { DrizzleRewardRepository } from './rewards/drizzle-reward-repository.ts';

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
  photoKey: null,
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

describe('progresso e loja (ADR-0035)', () => {
  beforeEach(async () => {
    await insertFamilies(db, { silva: ['lia'], souza: ['davi'] });
  });

  it('DrizzleSkillDayRepository: um registro por criança, Habilidade e dia; outra Família não sobrescreve', async () => {
    const skillDays = new DrizzleSkillDayRepository(db);
    const day = { familyId: 'silva', childId: 'lia', skill: 'studies' as const, date: calendarDate('2027-01-04'), points: 1 as const };

    await skillDays.save(day);
    await skillDays.save({ ...day, points: 2 });
    await skillDays.save({ ...day, date: calendarDate('2027-01-03') });

    expect(await skillDays.find('lia', 'studies', calendarDate('2027-01-04'))).toEqual({ ...day, points: 2 });
    expect(await skillDays.find('lia', 'home', calendarDate('2027-01-04'))).toBeNull();
    expect((await skillDays.listByChild('lia')).map((saved) => saved.date)).toEqual(['2027-01-03', '2027-01-04']);
    await expect(skillDays.save({ ...day, familyId: 'souza' })).rejects.toThrow('não pertence a esta família');
    // Linha nova com a Criança de outra Família: a chave estrangeira (child_id, family_id) recusa.
    await expect(skillDays.save({ ...day, date: calendarDate('2027-01-05'), familyId: 'souza' })).rejects.toThrow();
    expect(await skillDays.find('lia', 'studies', calendarDate('2027-01-05'))).toBeNull();
  });

  it('DrizzleAchievementRepository: ganhar de novo a mesma Conquista não muda nada', async () => {
    const achievements = new DrizzleAchievementRepository(db);
    const first: Achievement = { familyId: 'silva', childId: 'lia', badge: { kind: 'level-up', skill: 'studies', level: 2 }, earnedAt: t0 };

    await achievements.add(first);
    await achievements.add({ ...first, earnedAt: t1 });
    await achievements.add({ ...first, badge: { kind: 'first-task' }, earnedAt: t1 });

    expect(await achievements.listByChild('lia')).toEqual([first, { ...first, badge: { kind: 'first-task' }, earnedAt: t1 }]);
    await expect(achievements.add({ ...first, familyId: 'souza', badge: { kind: 'first-exchange' } })).rejects.toThrow();
  });

  it('DrizzleRewardRepository: grava, edita e não deixa outra Família sobrescrever', async () => {
    const rewards = new DrizzleRewardRepository(db);
    const reward = { id: 'r1', familyId: 'silva', name: 'Sorvete', seeds: 8 };

    await rewards.save(reward);
    await rewards.save({ ...reward, seeds: 10 });

    expect(await rewards.findById('r1')).toEqual({ ...reward, seeds: 10 });
    expect(await rewards.findById('outra')).toBeNull();
    await expect(rewards.save({ ...reward, familyId: 'souza' })).rejects.toThrow('não pertence a esta família');
  });

  it('DrizzleExchangeRequestRepository: acha pela chave do cliente, grava a decisão e a chave é única por criança', async () => {
    const exchangeRequests = new DrizzleExchangeRequestRepository(db);
    const request: ExchangeRequest = {
      id: 'x1',
      familyId: 'silva',
      childId: 'lia',
      requestKey: 'k1',
      rewardId: 'r1',
      rewardName: 'Sorvete',
      seeds: 8,
      status: 'pending',
      requestedAt: t0,
      decidedBy: null,
      decidedAt: null,
    };

    await exchangeRequests.save(request);
    await exchangeRequests.save({ ...request, status: 'approved', decidedBy: 'ana', decidedAt: t1 });

    const approved = { ...request, status: 'approved' as const, decidedBy: 'ana', decidedAt: t1 };
    expect(await exchangeRequests.findById('x1')).toEqual(approved);
    expect(await exchangeRequests.findByRequestKey('lia', 'k1')).toEqual(approved);
    expect(await exchangeRequests.findByRequestKey('lia', 'k2')).toBeNull();
    expect(await exchangeRequests.listByChild('lia')).toEqual([approved]);
    await expect(exchangeRequests.save({ ...request, id: 'x2' })).rejects.toThrow();
    await expect(exchangeRequests.save({ ...request, familyId: 'souza' })).rejects.toThrow('não pertence a esta família');
    await expect(exchangeRequests.save({ ...request, id: 'x3', requestKey: 'k3', familyId: 'souza' })).rejects.toThrow();
    expect(await exchangeRequests.findById('x3')).toBeNull();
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
