// Dados fictícios para desenvolvimento e demonstração (ADR-0016). Nenhum dado real.
// As Famílias passam pelos casos de uso do core, como no app; as Crianças entram direto na tabela
// até existir o caso de uso de cadastro (#15).
import { createGift, createAdjustment, toSaoPauloDate, type InviteCodeGenerator } from '@rotininha/core';
import { hashPassword } from 'better-auth/crypto';
import { getTableName, sql } from 'drizzle-orm';
import { createServer, type Server } from '../../composition.ts';
import { DrizzleSeedLedger } from '../seeds/drizzle-seed-ledger.ts';
import type { Database } from './client.ts';
import { accounts, children, schema, users } from './schema.ts';

/** Responsáveis do seed, com ids fixos. Todos entram com a senha SEED_PASSWORD. */
export const SEED_GUARDIANS = {
  ana: { userId: 'seed-ana', name: 'Ana Silva', email: 'ana@exemplo.com' },
  bruno: {
    userId: 'seed-bruno',
    name: 'Bruno Silva',
    email: 'bruno@exemplo.com',
  },
  carla: {
    userId: 'seed-carla',
    name: 'Carla Souza',
    email: 'carla@exemplo.com',
  },
} as const;

/** Senha fictícia das contas do seed, só para desenvolvimento e demonstração. */
export const SEED_PASSWORD = 'rotininha123';

/**
 * Padrões de desenho fictícios das Crianças do seed (grade 3×3, pontos 0 a 8 linha por linha). Só para
 * desenvolvimento e demonstração. Lia desenha um "L" (0-3-6-7), Davi uma diagonal com cauda (2-4-6-7);
 * Theo tem padrão em "Z" (0-1-2-4-6-7-8) e também "Entrar sem desenho" ligado.
 */
export const SEED_PATTERNS = {
  'seed-lia': [0, 3, 6, 7],
  'seed-theo': [0, 1, 2, 4, 6, 7, 8],
  'seed-davi': [2, 4, 6, 7],
} as const;

/** Convite aberto da Família Silva, para testar a entrada de um novo Responsável. */
export const SEED_OPEN_INVITE = 'CASA23';

export interface SeedResult {
  readonly silvaFamilyId: string;
  readonly souzaFamilyId: string;
}

/** Apaga todos os dados e recria as duas Famílias de exemplo. */
export async function seedDatabase(db: Database): Promise<SeedResult> {
  await resetDatabase(db);
  await insertSeedUsers(db);

  const codes = ['BRUN23', SEED_OPEN_INVITE];
  const fixedCodes: InviteCodeGenerator = {
    generate: () => codes.shift() ?? 'ZZZZ99',
  };
  const server = createServer(db, { codes: fixedCodes });
  const { ana, bruno, carla } = SEED_GUARDIANS;

  const silva = await server.family.create({
    person: ana,
    name: 'Família Silva',
  });
  const anaActor = {
    role: 'responsavel',
    id: ana.userId,
    familyId: silva.id,
  } as const;
  const brunoInvite = await server.family.createInvite(anaActor);
  await server.family.acceptInvite({ person: bruno, code: brunoInvite.code });
  await server.family.createInvite(anaActor);

  const souza = await server.family.create({
    person: carla,
    name: 'Família Souza',
  });

  const now = new Date();
  await db.insert(children).values([
    {
      id: 'seed-lia',
      familyId: silva.id,
      nickname: 'Lia',
      birthYear: 2018,
      avatarTone: 'tarde',
      createdAt: now,
    },
    {
      id: 'seed-theo',
      familyId: silva.id,
      nickname: 'Theo',
      birthYear: 2020,
      avatarTone: 'noite',
      createdAt: now,
    },
    {
      id: 'seed-davi',
      familyId: souza.id,
      nickname: 'Davi',
      birthYear: 2017,
      avatarTone: 'manha',
      createdAt: now,
    },
  ]);
  await seedTasks(server, anaActor, {
    role: 'responsavel',
    id: carla.userId,
    familyId: souza.id,
  });
  await seedMyDay(db, server, anaActor);

  await seedChildCredentials(server, { silva: silva.id, souza: souza.id });
  await seedChildPreferences(server, silva.id);

  return { silvaFamilyId: silva.id, souzaFamilyId: souza.id };
}

/** Esvazia todas as tabelas do schema (a lista sai do próprio schema). Só para o banco local e o de testes. */
export async function resetDatabase(db: Database): Promise<void> {
  const tables = Object.values(schema).map((table) =>
    sql.identifier(getTableName(table)),
  );
  await db.execute(
    sql`truncate table ${sql.join(tables, sql`, `)} restart identity cascade`,
  );
}

type SeedActor = Parameters<Server['tasks']['create']>[0];

/** Rotina fictícia: Tarefas da Lia (uma com horário, uma guiada, duas à tarde para a Escolha), do Theo e do Davi. */
async function seedTasks(
  server: Server,
  silva: SeedActor,
  souza: SeedActor,
): Promise<void> {
  const lia = { kind: 'child', childId: 'seed-lia' } as const;
  await server.tasks.create(silva, {
    target: { kind: 'all-children' },
    task: {
      title: 'Escovar os dentes',
      icon: 'manha',
      skill: 'self-care',
      recurrence: { kind: 'daily' },
      period: 'morning',
      seeds: 2,
    },
  });
  await server.tasks.create(silva, {
    target: lia,
    task: {
      title: 'Arrumar a mochila',
      icon: 'escola',
      skill: 'organization',
      steps: [
        'Tire tudo da mochila',
        'Guarde o que não vai usar hoje',
        'Coloque os cadernos do dia',
        'Feche e deixe perto da porta',
      ],
      recurrence: { kind: 'weekly', weekdays: [1, 2, 3, 4, 5] },
      period: 'morning',
      schedule: { start: '07:30', end: '07:45' },
      seeds: 3,
    },
  });
  await server.tasks.create(silva, {
    target: lia,
    task: {
      title: 'Ler um livro',
      icon: 'estrela',
      skill: 'studies',
      recurrence: { kind: 'daily' },
      period: 'afternoon',
      timing: { kind: 'guided', durationMinutes: 20, minimumTime: true },
      seeds: 4,
    },
  });
  await server.tasks.create(silva, {
    target: lia,
    task: {
      title: 'Andar de bicicleta',
      icon: 'play',
      skill: 'movement',
      recurrence: { kind: 'daily' },
      period: 'afternoon',
      childCanReorder: true,
      seeds: 2,
    },
  });
  await server.tasks.create(silva, {
    target: lia,
    task: {
      title: 'Jogar videogame',
      icon: 'play',
      skill: 'social',
      recurrence: { kind: 'weekly', weekdays: [0, 6] },
      period: 'evening',
      timing: { kind: 'max', limitMinutes: 60 },
      confirmation: { kind: 'autonomous' },
      seeds: 1,
    },
  });
  await server.tasks.create(souza, {
    target: { kind: 'child', childId: 'seed-davi' },
    task: {
      title: 'Guardar os brinquedos',
      icon: 'casa',
      skill: 'home',
      recurrence: { kind: 'daily' },
      period: 'evening',
      seeds: 2,
    },
  });
}

/**
 * O "Meu dia" da Lia (#18): sementes no livro (dois Brindes e um Ajuste fictícios), uma Escolha para a tarde
 * de hoje e uma Tarefa da noite, sem horário, que ela pode mudar de lugar.
 */
async function seedMyDay(db: Database, server: Server, silva: SeedActor): Promise<void> {
  const ledger = new DrizzleSeedLedger(db);
  const base = { familyId: silva.familyId, childId: 'seed-lia', by: silva.id };
  const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  await ledger.add(createGift({ ...base, id: 'seed-lia-gift-1', seeds: 10, reason: 'Semana inteira escovando os dentes', at: daysAgo(6) }));
  await ledger.add(createGift({ ...base, id: 'seed-lia-gift-2', seeds: 8, reason: 'Ajudou a arrumar a sala', at: daysAgo(3) }));
  await ledger.add(
    createAdjustment({ ...base, id: 'seed-lia-adjustment-1', direction: 'credit', seeds: 4, reason: 'Leitura de ontem que não foi marcada', at: daysAgo(1) }, 18),
  );

  const lia = { kind: 'child', childId: 'seed-lia' } as const;
  const option = (title: string, icon: string, skill: 'home' | 'studies') =>
    server.tasks.create(silva, {
      target: lia,
      task: { title, icon, skill, recurrence: { kind: 'daily' }, period: 'afternoon', seeds: 2 },
    });
  const [plants] = await option('Regar as plantas', 'casa', 'home');
  const [drawing] = await option('Fazer um desenho', 'estrela', 'studies');
  if (plants && drawing) {
    await server.tasks.offerChoice(silva, {
      childId: 'seed-lia',
      date: toSaoPauloDate(new Date()),
      period: 'afternoon',
      taskIds: [plants.id, drawing.id],
    });
  }
  await server.tasks.create(silva, {
    target: lia,
    task: {
      title: 'Separar a roupa de amanhã',
      icon: 'casa',
      skill: 'organization',
      recurrence: { kind: 'daily' },
      period: 'evening',
      childCanReorder: true,
      seeds: 2,
    },
  });
}

/** Usuários e credenciais do Better Auth para os Responsáveis do seed, com ids fixos. */
async function insertSeedUsers(db: Database): Promise<void> {
  const password = await hashPassword(SEED_PASSWORD);
  const people = Object.values(SEED_GUARDIANS);
  await db
    .insert(users)
    .values(
      people.map(({ userId, name, email }) => ({ id: userId, name, email })),
    );
  await db
    .insert(accounts)
    .values(
      people.map(({ userId }) => ({
        id: `${userId}-credential`,
        accountId: userId,
        providerId: 'credential',
        userId,
        password,
      })),
    );
}

/** Padrões de desenho e "Entrar sem desenho" das Crianças do seed, pelos casos de uso, como no app. */
async function seedChildCredentials(server: ReturnType<typeof createServer>, families: { silva: string; souza: string }): Promise<void> {
  const ana = { role: 'responsavel', id: SEED_GUARDIANS.ana.userId, familyId: families.silva } as const;
  const carla = { role: 'responsavel', id: SEED_GUARDIANS.carla.userId, familyId: families.souza } as const;
  await server.access.setPattern(ana, 'seed-lia', SEED_PATTERNS['seed-lia']);
  await server.access.setPattern(ana, 'seed-theo', SEED_PATTERNS['seed-theo']);
  await server.access.setSignInWithoutPattern(ana, 'seed-theo', true);
  await server.access.setPattern(carla, 'seed-davi', SEED_PATTERNS['seed-davi']);
}

/** Preferências fictícias (ADR-0022): a Lia com fonte maior, paleta Mar e tema escuro; os outros no padrão. */
async function seedChildPreferences(server: ReturnType<typeof createServer>, silva: string): Promise<void> {
  const ana = { role: 'responsavel', id: SEED_GUARDIANS.ana.userId, familyId: silva } as const;
  await server.preferences.update(ana, 'seed-lia', { fontSize: 3, palette: 'mar', colorMode: 'dark' });
}
