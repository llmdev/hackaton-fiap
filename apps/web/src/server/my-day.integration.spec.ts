import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { calendarDate, createGift, occurrenceSeedEntry, type Actor, type TaskInput } from '@rotininha/core';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './composition.ts';
import { seedEntries } from './infrastructure/db/schema.ts';
import { resetDatabase } from './infrastructure/db/seed.ts';
import { DrizzleSeedLedger } from './infrastructure/seeds/drizzle-seed-ledger.ts';
import { LocalFileStorage } from './infrastructure/storage/local-file-storage.ts';
import { connectTestDatabase, insertUsers, manualClock, queuedCodes, sequentialIds } from './testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const ledger = new DrizzleSeedLedger(db);
const today = calendarDate('2027-01-04'); // segunda-feira
let uploads: string;

const task = (title: string, overrides: Partial<TaskInput> = {}): TaskInput => ({
  title,
  icon: 'estrela',
  skill: 'home',
  recurrence: { kind: 'daily' },
  period: 'afternoon',
  seeds: 2,
  ...overrides,
});

async function setup() {
  const server = createServer(db, {
    // Meio-dia em São Paulo do dia 04/01/2027.
    clock: manualClock('2027-01-04T15:00:00.000Z'),
    ids: sequentialIds(),
    codes: queuedCodes('AAA234'),
    files: new LocalFileStorage(uploads),
  });
  const familyA = await server.family.create({ person: { userId: 'ana', name: 'Ana' }, name: 'Família A' });
  const familyB = await server.family.create({ person: { userId: 'carla', name: 'Carla' }, name: 'Família B' });
  const ana: Actor = { role: 'responsavel', id: 'ana', familyId: familyA.id };
  const carla: Actor = { role: 'responsavel', id: 'carla', familyId: familyB.id };
  const lia = await server.children.add(ana, { nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde' });
  const davi = await server.children.add(carla, { nickname: 'Davi', birthYear: 2017, avatarTone: 'manha' });
  const liaActor: Actor = { role: 'crianca', id: lia.id, familyId: familyA.id };
  const daviActor: Actor = { role: 'crianca', id: davi.id, familyId: familyB.id };
  const forLia = (input: TaskInput) => server.tasks.create(ana, { target: { kind: 'child', childId: lia.id }, task: input });
  return { server, ana, carla, lia, davi, liaActor, daviActor, forLia };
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

describe('Meu dia no Postgres', () => {
  it('a Tarefa criada pelo Responsável no web aparece no Meu dia da Criança', async () => {
    const { server, liaActor, forLia } = await setup();
    expect((await server.myDay.get(liaActor)).items).toEqual([]);

    const [created] = await forLia(task('Ler um livro', { steps: ['Escolha o livro'] }));
    const day = await server.myDay.get(liaActor);
    expect(day.date).toBe(today);
    expect(day.items).toMatchObject([{ taskId: created?.id, title: 'Ler um livro', status: 'pending', steps: ['Escolha o livro'] }]);
    expect(day.featuredOccurrenceId).toBe(`${created?.id}@${today}`);
  });

  it('CA-001-19: escolher deixa só a escolhida no dia, e trocar depois é recusado', async () => {
    const { server, ana, lia, liaActor, forLia } = await setup();
    const [bike] = await forLia(task('Bicicleta'));
    const [rope] = await forLia(task('Pular corda'));
    const choice = await server.tasks.offerChoice(ana, { childId: lia.id, date: today, period: 'afternoon', taskIds: [bike?.id ?? '', rope?.id ?? ''] });

    const before = await server.myDay.get(liaActor);
    expect(before.items).toEqual([]);
    expect(before.pendingChoices.map((pending) => pending.options.map((option) => option.title))).toEqual([['Bicicleta', 'Pular corda']]);

    const after = await server.myDay.choose(liaActor, { choiceId: choice.id, taskId: rope?.id ?? '' });
    expect(after.pendingChoices).toEqual([]);
    expect(after.items.map((item) => item.title)).toEqual(['Pular corda']);
    await expect(server.myDay.choose(liaActor, { choiceId: choice.id, taskId: bike?.id ?? '' })).rejects.toMatchObject({ code: 'choice.already-chosen' });
  });

  it('CA-001-20: a Criança sobe a Tarefa com a permissão e não mexe na que tem horário', async () => {
    const { server, liaActor, forLia } = await setup();
    const [school] = await forLia(task('Lição', { schedule: { start: '14:00', end: '15:00' } }));
    await forLia(task('Ler'));
    const [bike] = await forLia(task('Bicicleta', { childCanReorder: true }));

    const day = await server.myDay.reorder(liaActor, { taskId: bike?.id ?? '', direction: 'up' });
    expect(day.items.map((item) => item.title)).toEqual(['Lição', 'Bicicleta', 'Ler']);
    await expect(server.myDay.reorder(liaActor, { taskId: bike?.id ?? '', direction: 'up' })).rejects.toMatchObject({ code: 'task.reorder-scheduled' });
    await expect(server.myDay.reorder(liaActor, { taskId: school?.id ?? '', direction: 'down' })).rejects.toMatchObject({ code: 'task.reorder-scheduled' });
  });

  it('CA-002-08: a Criança de outra Família não vê nem mexe nas Tarefas e Escolhas desta', async () => {
    const { server, ana, lia, liaActor, daviActor, forLia } = await setup();
    const [bike] = await forLia(task('Bicicleta', { childCanReorder: true }));
    const [rope] = await forLia(task('Pular corda'));
    const choice = await server.tasks.offerChoice(ana, { childId: lia.id, date: today, period: 'afternoon', taskIds: [bike?.id ?? '', rope?.id ?? ''] });

    expect((await server.myDay.get(daviActor)).items).toEqual([]);
    await expect(server.myDay.choose(daviActor, { choiceId: choice.id, taskId: bike?.id ?? '' })).rejects.toMatchObject({ code: 'choice.not-found' });
    await expect(server.myDay.reorder(daviActor, { taskId: bike?.id ?? '', direction: 'down' })).rejects.toMatchObject({ code: 'task.not-found' });
    expect((await server.myDay.get(liaActor)).pendingChoices).toHaveLength(1);
  });

  it('CA-002-07: a sessão do Responsável não usa o Meu dia da Criança', async () => {
    const { server, ana } = await setup();
    await expect(server.myDay.get(ana)).rejects.toMatchObject({ code: 'access.child-only' });
  });
});

describe('Livro de Sementes no Postgres', () => {
  it('o crédito de uma Ocorrência entra uma vez só, e o saldo aparece no Meu dia', async () => {
    const { server, lia, liaActor } = await setup();
    const credit = { occurrenceId: `t1@${today}`, familyId: liaActor.familyId, childId: lia.id, skill: 'home' as const, seeds: 3, at: new Date('2027-01-04T15:00:00.000Z') };
    await ledger.add(occurrenceSeedEntry(credit));
    await ledger.add(occurrenceSeedEntry(credit));
    const gift = createGift({ id: 'g1', familyId: liaActor.familyId, childId: lia.id, seeds: 5, by: 'ana', at: new Date('2027-01-04T16:00:00.000Z') });
    await ledger.add(gift);
    await ledger.save({ ...gift, seenAt: new Date('2027-01-04T17:00:00.000Z') });

    expect(await ledger.listByChild(lia.id)).toEqual([occurrenceSeedEntry(credit), { ...gift, seenAt: new Date('2027-01-04T17:00:00.000Z') }]);
    expect((await server.myDay.get(liaActor)).seedBalance).toBe(8);
  });

  it('CA-002-08: uma linha com a Família errada não entra no livro da Criança', async () => {
    const { lia, carla } = await setup();
    const entry = createGift({ id: 'g1', familyId: carla.familyId, childId: lia.id, seeds: 5, by: 'carla', at: new Date() });
    await expect(ledger.add(entry)).rejects.toThrow();
    expect(await ledger.listByChild(lia.id)).toEqual([]);
  });

  it('CA-002-09: excluir a Criança apaga o livro dela', async () => {
    const { server, ana, lia } = await setup();
    await ledger.add(createGift({ id: 'g1', familyId: ana.familyId, childId: lia.id, seeds: 5, by: 'ana', at: new Date() }));
    await server.children.delete(ana, lia.id, 'Lia');
    expect(await db.select().from(seedEntries).where(eq(seedEntries.childId, lia.id))).toEqual([]);
  });
});
