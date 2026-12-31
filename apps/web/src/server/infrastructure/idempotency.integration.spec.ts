// Idempotência e transação compartilhada contra o Postgres real (ADR-0016, ADR-0035): a chave e as escritas
// da ação caem na mesma transação, uma chamada simultânea espera a primeira e a criança serializa as escritas.
import { createGift } from '@rotininha/core';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { insertFamilies } from '../testing/family-fixture.ts';
import { connectTestDatabase } from '../testing/test-database.ts';
import { idempotencyKeys } from './db/schema.ts';
import { resetDatabase } from './db/seed.ts';
import { inTransaction, lockChild } from './db/transaction.ts';
import { DrizzleIdempotencyStore } from './idempotency/drizzle-idempotency-store.ts';
import { DrizzleRewardRepository } from './rewards/drizzle-reward-repository.ts';
import { DrizzleSeedLedger } from './seeds/drizzle-seed-ledger.ts';

const connection = connectTestDatabase();
const { db } = connection;
const store = new DrizzleIdempotencyStore(db);
const rewardRepository = new DrizzleRewardRepository(db);
const seedLedger = new DrizzleSeedLedger(db);
const lia = { familyId: 'silva', childId: 'lia' };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Falha se `work` não terminar em `ms`: um deadlock apareceria como espera sem fim. */
async function withinMs<T>(ms: number, work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`não terminou em ${ms} ms (deadlock?)`)), ms);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function storedKeys(): Promise<string[]> {
  return (await db.select({ key: idempotencyKeys.key }).from(idempotencyKeys)).map((row) => row.key);
}

beforeEach(async () => {
  await resetDatabase(db);
  await insertFamilies(db, { silva: ['lia', 'theo'], souza: ['davi'] });
});

afterAll(async () => {
  await connection.close();
});

describe('DrizzleIdempotencyStore', () => {
  it('duas chamadas simultâneas com a mesma chave: só uma roda e devolve true; a outra espera e devolve false', async () => {
    let runs = 0;
    const action = async () => {
      runs += 1;
      await sleep(100);
    };

    const results = await withinMs(10_000, Promise.all([store.once('k1', action, lia), store.once('k1', action, lia)]));

    expect(results.sort()).toEqual([false, true]);
    expect(runs).toBe(1);
    expect(await store.once('k1', action, lia)).toBe(false);
    expect(await storedKeys()).toEqual(['k1']);
  });

  it('a ação que falha libera a chave e desfaz as escritas dela; a nova tentativa roda', async () => {
    const reward = { id: 'r1', familyId: 'silva', name: 'Sorvete', seeds: 8 };
    const failing = store.once(
      'k1',
      async () => {
        await rewardRepository.save(reward);
        throw new Error('banco fora');
      },
      lia,
    );

    await expect(failing).rejects.toThrow('banco fora');
    expect(await rewardRepository.findById('r1')).toBeNull();
    expect(await storedKeys()).toEqual([]);

    expect(await store.once('k1', () => rewardRepository.save(reward), lia)).toBe(true);
    expect(await rewardRepository.findById('r1')).toEqual(reward);
  });

  it('a chamada que esperava roda se a primeira falhar', async () => {
    let runs = 0;
    const first = store.once(
      'k1',
      async () => {
        await sleep(150);
        throw new Error('falhou');
      },
      lia,
    );
    await sleep(30);
    const second = store.once(
      'k1',
      async () => {
        runs += 1;
      },
      lia,
    );

    await expect(first).rejects.toThrow('falhou');
    expect(await withinMs(10_000, second)).toBe(true);
    expect(runs).toBe(1);
  });

  it('recusa uma criança de outra Família, sem gravar a chave', async () => {
    await expect(store.once('k1', async () => undefined, { familyId: 'silva', childId: 'davi' })).rejects.toMatchObject({
      code: 'child.not-in-family',
    });
    expect(await storedKeys()).toEqual([]);
  });
});

describe('transação compartilhada', () => {
  it('transações com scope.childId da mesma criança rodam uma de cada vez', async () => {
    const events: string[] = [];
    const work = (name: string) =>
      inTransaction(
        db,
        async () => {
          events.push(`${name}:começo`);
          await sleep(150);
          events.push(`${name}:fim`);
        },
        { childId: 'lia', familyId: 'silva' },
      );

    await withinMs(10_000, Promise.all([work('a'), work('b')]));

    expect([events.slice(0, 2), events.slice(2)].map((pair) => pair.map((event) => event.split(':')[1]))).toEqual([
      ['começo', 'fim'],
      ['começo', 'fim'],
    ]);
  });

  it('crianças diferentes não esperam uma pela outra', async () => {
    const events: string[] = [];
    const work = (childId: string) =>
      inTransaction(
        db,
        async () => {
          events.push(`${childId}:começo`);
          await sleep(150);
          events.push(`${childId}:fim`);
        },
        { childId },
      );

    await withinMs(10_000, Promise.all([work('lia'), work('theo')]));

    expect(events.slice(0, 2).every((event) => event.endsWith(':começo'))).toBe(true);
  });

  it('seeds.add dentro do once não trava: o Livro de Sementes entra na mesma transação, com a criança já travada', async () => {
    const gift = createGift({ id: 'g1', familyId: 'silva', childId: 'lia', seeds: 5, by: 'ana', at: new Date('2027-01-04T15:00:00.000Z') });

    const ran = await withinMs(5_000, store.once('k1', () => seedLedger.add(gift), lia));

    expect(ran).toBe(true);
    expect(await seedLedger.listByChild('lia')).toEqual([gift]);
  });

  it('se a ação falha depois de seeds.add, a linha do livro também é desfeita', async () => {
    const gift = createGift({ id: 'g1', familyId: 'silva', childId: 'lia', seeds: 5, by: 'ana', at: new Date('2027-01-04T15:00:00.000Z') });
    const failing = store.once(
      'k1',
      async () => {
        await seedLedger.add(gift);
        throw new Error('banco fora');
      },
      lia,
    );

    await expect(failing).rejects.toThrow('banco fora');
    expect(await seedLedger.listByChild('lia')).toEqual([]);
  });

  // Regressão: com FOR UPDATE, o KEY SHARE da chave estrangeira das duas chaves dava deadlock (ADR-0035).
  it('dois Brindes simultâneos para a mesma criança, cada um com a sua chave, entram os dois, sem deadlock', async () => {
    const gift = (id: string) => createGift({ id, familyId: 'silva', childId: 'lia', seeds: 5, by: 'ana', at: new Date('2027-01-04T15:00:00.000Z') });

    const results = await withinMs(10_000, Promise.all([store.once('k1', () => seedLedger.add(gift('g1')), lia), store.once('k2', () => seedLedger.add(gift('g2')), lia)]));

    expect(results).toEqual([true, true]);
    expect((await seedLedger.listByChild('lia')).map((entry) => entry.id).sort()).toEqual(['g1', 'g2']);
  });

  it('once dentro de transactional com a criança travada é recusado, e o once simultâneo roda sem deadlock', async () => {
    // Reprodução do QA: a ordem criança → chave, contra um once que faz chave → criança, dava 40P01.
    let runs = 0;
    const action = async () => {
      runs += 1;
    };
    const inverted = inTransaction(
      db,
      async () => {
        await sleep(50);
        return store.once('K', action, lia);
      },
      { childId: 'lia', familyId: 'silva' },
    );
    const plain = store.once('K', action, lia);

    const [invertedResult, plainResult] = await withinMs(10_000, Promise.allSettled([inverted, plain]));

    expect(invertedResult).toMatchObject({ status: 'rejected', reason: expect.objectContaining({ message: expect.stringMatching(/depois de travar uma criança/) }) });
    expect(plainResult).toEqual({ status: 'fulfilled', value: true });
    expect(runs).toBe(1);
  });

  it('once dentro de outro once é recusado e desfaz a chave de fora', async () => {
    const nested = store.once('fora', () => store.once('dentro', async () => undefined, lia).then(() => undefined), lia);

    await expect(nested).rejects.toThrow(/dentro de outra \(once dentro de once\)/);
    expect(await storedKeys()).toEqual([]);
  });

  it('once dentro de transactional sem criança travada entra na transação', async () => {
    const ran = await inTransaction(db, () => store.once('k1', () => rewardRepository.save({ id: 'r1', familyId: 'silva', name: 'Sorvete', seeds: 8 }), lia));

    expect(ran).toBe(true);
    expect(await storedKeys()).toEqual(['k1']);
  });

  it('uma transação nunca trava duas crianças', async () => {
    const twoChildren = inTransaction(db, async () => {
      await lockChild(db, 'lia', 'silva');
      await lockChild(db, 'theo', 'silva');
    });

    await expect(twoChildren).rejects.toThrow('A transação já travou outra criança');
  });

  it('lockChild fora de uma transação é erro de programação', async () => {
    await expect(lockChild(db, 'lia')).rejects.toThrow('lockChild só roda dentro de inTransaction.');
  });
});
