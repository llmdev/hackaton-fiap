import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  calendarDate,
  currentDefinition,
  openOccurrence,
  planOccurrences,
  startOccurrence,
  type Actor,
  type TaskInput,
} from '@rotininha/core';
import { sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './composition.ts';
import { resetDatabase } from './infrastructure/db/seed.ts';
import { LocalFileStorage } from './infrastructure/storage/local-file-storage.ts';
import { DrizzleChoiceRepository } from './infrastructure/task/drizzle-choice-repository.ts';
import { DrizzleOccurrenceRepository } from './infrastructure/task/drizzle-occurrence-repository.ts';
import { DrizzleTaskRepository } from './infrastructure/task/drizzle-task-repository.ts';
import {
  connectTestDatabase,
  insertUsers,
  manualClock,
  queuedCodes,
  selectRows,
  sequentialIds,
} from './testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const taskRepository = new DrizzleTaskRepository(db);
const choiceRepository = new DrizzleChoiceRepository(db);
const occurrenceRepository = new DrizzleOccurrenceRepository(db);
const today = calendarDate('2027-01-04');
const tomorrow = calendarDate('2027-01-05');
let uploads: string;

const guardian = (id: string, familyId: string): Actor => ({
  role: 'responsavel',
  id,
  familyId,
});
const reading = (overrides: Partial<TaskInput> = {}): TaskInput => ({
  title: 'Ler um livro',
  icon: 'estrela',
  skill: 'studies',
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
  const familyA = await server.family.create({
    person: { userId: 'ana', name: 'Ana' },
    name: 'Família A',
  });
  const familyB = await server.family.create({
    person: { userId: 'carla', name: 'Carla' },
    name: 'Família B',
  });
  const ana = guardian('ana', familyA.id);
  const carla = guardian('carla', familyB.id);
  const lia = await server.children.add(ana, {
    nickname: 'Lia',
    birthYear: 2018,
    avatarTone: 'tarde',
  });
  const theo = await server.children.add(ana, {
    nickname: 'Theo',
    birthYear: 2020,
    avatarTone: 'noite',
  });
  const davi = await server.children.add(carla, {
    nickname: 'Davi',
    birthYear: 2017,
    avatarTone: 'manha',
  });
  return { server, ana, carla, lia, theo, davi };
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

describe('Tarefas no Postgres', () => {
  it('grava a Tarefa com as uniões do core e a lê de volta igual', async () => {
    const { server, ana, lia } = await setup();
    const input = reading({
      steps: ['Escolha o livro', 'Leia 10 páginas'],
      recurrence: { kind: 'weekly', weekdays: [1, 3, 5] },
      schedule: { start: '15:00', end: '15:30' },
      timing: { kind: 'guided', durationMinutes: 20, minimumTime: true },
      confirmation: { kind: 'by-level', level: 4 },
    });
    const [created] = await server.tasks.create(ana, {
      target: { kind: 'child', childId: lia.id },
      task: input,
    });

    expect(await server.tasks.find(ana, created?.id ?? '')).toEqual(created);
    expect(await server.tasks.list(ana, lia.id)).toEqual([created]);
  });

  it('CA-001-03: "para todas as crianças" grava uma Tarefa independente para cada Criança', async () => {
    const { server, ana, lia, theo } = await setup();
    const created = await server.tasks.create(ana, {
      target: { kind: 'all-children' },
      task: reading(),
    });
    expect(created.map((task) => task.childId)).toEqual([lia.id, theo.id]);

    await server.tasks.edit(ana, created[0]?.id ?? '', {
      title: 'Ler dois capítulos',
    });
    const [theoTask] = await server.tasks.list(ana, theo.id);
    expect(theoTask && currentDefinition(theoTask).title).toBe('Ler um livro');
  });

  it('CA-001-02: a edição guarda uma revisão a partir de amanhã e a de hoje continua valendo', async () => {
    const { server, ana, lia } = await setup();
    const [task] = await server.tasks.create(ana, {
      target: { kind: 'child', childId: lia.id },
      task: reading({ seeds: 2 }),
    });
    await server.tasks.edit(ana, task?.id ?? '', { seeds: 5 });

    const stored = await taskRepository.listByChild(lia.id);
    const planned = planOccurrences(stored, [], today, tomorrow);
    expect(
      planned.map((occurrence) => [
        occurrence.date,
        occurrence.definition.seeds,
      ]),
    ).toEqual([
      [today, 2],
      [tomorrow, 5],
    ]);
  });

  it('exclui a Tarefa: some da lista, mas a revisão fica guardada para o histórico', async () => {
    const { server, ana, lia } = await setup();
    const [task] = await server.tasks.create(ana, {
      target: { kind: 'child', childId: lia.id },
      task: reading(),
    });
    await server.tasks.delete(ana, task?.id ?? '');

    expect(await server.tasks.list(ana, lia.id)).toEqual([]);
    expect((await taskRepository.findById(task?.id ?? ''))?.endsFrom).toBe(
      tomorrow,
    );
  });

  it('CA-001-19: grava a Escolha com a Família da Criança e a lê no intervalo', async () => {
    const { server, ana, lia } = await setup();
    const target = { kind: 'child', childId: lia.id } as const;
    const [bike] = await server.tasks.create(ana, {
      target,
      task: reading({ title: 'Andar de bicicleta' }),
    });
    const [rope] = await server.tasks.create(ana, {
      target,
      task: reading({ title: 'Pular corda' }),
    });
    const choice = await server.tasks.offerChoice(ana, {
      childId: lia.id,
      date: tomorrow,
      period: 'afternoon',
      taskIds: [bike?.id ?? '', rope?.id ?? ''],
    });

    expect(await choiceRepository.listByChild(lia.id, today, tomorrow)).toEqual(
      [choice],
    );
    const rows = await selectRows<{ family_id: string }>(
      db,
      sql`select family_id from choices where id = ${choice.id}`,
    );
    expect(rows).toEqual([{ family_id: ana.familyId }]);
  });

  it('CA-002-08: outra Família não lista, vê, edita, exclui nem sobrescreve a Tarefa', async () => {
    const { server, ana, carla, lia } = await setup();
    const [task] = await server.tasks.create(ana, {
      target: { kind: 'child', childId: lia.id },
      task: reading(),
    });
    const id = task?.id ?? '';

    await expect(server.tasks.list(carla, lia.id)).rejects.toMatchObject({
      code: 'task.child-not-in-family',
    });
    await expect(server.tasks.find(carla, id)).rejects.toMatchObject({
      code: 'task.not-found',
    });
    await expect(
      server.tasks.edit(carla, id, { seeds: 9 }),
    ).rejects.toMatchObject({ code: 'task.not-found' });
    await expect(server.tasks.delete(carla, id)).rejects.toMatchObject({
      code: 'task.not-found',
    });
    await expect(
      server.tasks.create(carla, {
        target: { kind: 'child', childId: lia.id },
        task: reading(),
      }),
    ).rejects.toMatchObject({
      code: 'task.child-not-in-family',
    });
    await expect(
      taskRepository.save({ ...(task ?? never()), familyId: carla.familyId }),
    ).rejects.toThrow();
    expect((await taskRepository.findById(id))?.familyId).toBe(ana.familyId);
  });

  it('abre a Ocorrência uma vez só e grava o estado com o histórico', async () => {
    const { server, ana, lia } = await setup();
    await server.tasks.create(ana, {
      target: { kind: 'child', childId: lia.id },
      task: reading(),
    });
    const [planned] = planOccurrences(
      await taskRepository.listByChild(lia.id),
      [],
      today,
      today,
    );
    const opened = openOccurrence(planned ?? never(), ana.familyId);

    await occurrenceRepository.create(opened);
    const started = startOccurrence(
      opened,
      { role: 'crianca', id: lia.id },
      new Date('2027-01-04T15:05:00.000Z'),
    );
    await occurrenceRepository.save(started);
    await occurrenceRepository.create(opened);

    expect(await occurrenceRepository.findById(opened.id)).toEqual(started);
    expect(
      await occurrenceRepository.listByChild(lia.id, today, tomorrow),
    ).toEqual([started]);
    await expect(
      occurrenceRepository.save({ ...started, familyId: 'outra' }),
    ).rejects.toThrow();
  });

  it('CA-002-09: excluir a Criança apaga as Tarefas, Ocorrências e Escolhas dela', async () => {
    const { server, ana, lia, theo } = await setup();
    const created = await server.tasks.create(ana, {
      target: { kind: 'all-children' },
      task: reading(),
    });
    const liaTasks = created.filter((task) => task.childId === lia.id);
    await server.tasks.create(ana, {
      target: { kind: 'child', childId: lia.id },
      task: reading({ title: 'Pular corda' }),
    });
    const liaIds = (await taskRepository.listByChild(lia.id)).map(
      (task) => task.id,
    );
    await server.tasks.offerChoice(ana, {
      childId: lia.id,
      date: today,
      period: 'afternoon',
      taskIds: liaIds,
    });
    const [planned] = planOccurrences(liaTasks, [], today, today);
    await occurrenceRepository.create(
      openOccurrence(planned ?? never(), ana.familyId),
    );

    await server.children.delete(ana, lia.id, 'Lia');

    for (const table of ['tasks', 'occurrences', 'choices']) {
      const rows = await selectRows<{ id: string }>(
        db,
        sql`select id from ${sql.identifier(table)} where child_id = ${lia.id}`,
      );
      expect(rows).toEqual([]);
    }
    expect(await taskRepository.listByChild(theo.id)).toHaveLength(1);
  });
});

function never(): never {
  throw new Error('O cenário do teste não criou o que devia.');
}
