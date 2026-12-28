// Login da Criança contra o Postgres real: plugin do Better Auth + casos de uso de acesso (ADR-0017, ADR-0030).
// Cobre o que o ADR-0017 pede de teste: aparelho não vinculado, hash, limite de tentativas e outra Família.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Actor } from '@rotininha/core';
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './composition.ts';
import { toProfileMeResponse } from './http/me.ts';
import { childCredentials, linkedDevices, sessions, users } from './infrastructure/db/schema.ts';
import { scryptPatternHasher } from './infrastructure/access/pattern-hasher.ts';
import { resetDatabase } from './infrastructure/db/seed.ts';
import { LocalFileStorage } from './infrastructure/storage/local-file-storage.ts';
import { RecordingPatternLockAlertsForTests } from './testing/recording-pattern-lock-alerts.ts';
import { connectTestDatabase, manualClock, queuedCodes, sequentialIds } from './testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const BASE_URL = 'http://localhost:3000';
const liaPattern = [0, 3, 6, 7];
const wrong = [8, 5, 2, 1];

const guardian = (id: string, familyId: string): Actor => ({ role: 'responsavel', id, familyId });

async function setup() {
  const clock = manualClock('2027-01-04T12:00:00.000Z');
  const alerts = new RecordingPatternLockAlertsForTests();
  const resetLinks: string[] = [];
  // Conta quantos desenhos chegam a ser verificados (o scrypt é o caminho caro que o limite protege).
  const verifications = { count: 0 };
  const patternHasher = {
    hash: scryptPatternHasher.hash,
    verify: async (...args: Parameters<typeof scryptPatternHasher.verify>) => {
      verifications.count += 1;
      return scryptPatternHasher.verify(...args);
    },
  };
  const server = createServer(
    db,
    {
      clock,
      ids: sequentialIds(),
      codes: queuedCodes('AAA234'),
      files: new LocalFileStorage(join(tmpdir(), 'rotininha-child-sign-in')),
      patternLockAlerts: alerts,
      patternHasher,
    },
    { baseURL: BASE_URL, secret: 'segredo-dos-testes-de-integracao-0123456789', mailer: { send: async (message) => void resetLinks.push(message.to) } },
  );
  const anaAccount = await server.accounts.signUp({ name: 'Ana', email: 'ana@teste.rotininha', password: 'senha-da-ana' }, new Headers());
  const carlaAccount = await server.accounts.signUp({ name: 'Carla', email: 'carla@teste.rotininha', password: 'senha-da-carla' }, new Headers());
  const silva = await server.family.create({ person: { userId: anaAccount.userId, name: 'Ana' }, name: 'Família Silva' });
  const souza = await server.family.create({ person: { userId: carlaAccount.userId, name: 'Carla' }, name: 'Família Souza' });
  const ana = guardian(anaAccount.userId, silva.id);
  const carla = guardian(carlaAccount.userId, souza.id);
  const lia = await server.children.add(ana, { nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde' });
  const davi = await server.children.add(carla, { nickname: 'Davi', birthYear: 2017, avatarTone: 'manha' });
  await server.access.setPattern(ana, lia.id, liaPattern);
  await server.access.setPattern(carla, davi.id, liaPattern);
  const { token } = await server.access.linkDevice(ana);
  return { server, clock, alerts, verifications, resetLinks, ana, carla, lia, davi, token };
}

type Server = Awaited<ReturnType<typeof setup>>['server'];

/** Chama um endpoint do Better Auth como o app mobile: origem pelo `expo-origin` e token do aparelho no cabeçalho. */
async function callAuth(server: Server, path: string, body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return server.auth.handler(
    new Request(`${BASE_URL}/api/auth${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'expo-origin': 'rotininha://', ...headers },
      body: JSON.stringify(body),
    }),
  );
}

function sessionCookie(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((header) => header.split(';')[0])
    .join('; ');
}

const signInWithPattern = (server: Server, token: string | null, childId: string, pattern: number[]) =>
  callAuth(server, '/sign-in/pattern', { childId, pattern }, token ? { 'x-rotininha-device': token } : {});

beforeEach(async () => {
  await resetDatabase(db);
});

afterAll(async () => {
  await connection.close();
});

describe('login da Criança pelo Padrão de desenho', () => {
  it('no aparelho vinculado, o padrão certo abre a sessão da Criança, que só vale com o aparelho', async () => {
    const { server, lia, token } = await setup();
    const response = await signInWithPattern(server, token, lia.id, liaPattern);
    expect(response.status).toBe(200);
    const cookie = sessionCookie(response);
    expect(cookie).toContain('session_token');

    const profile = await server.accounts.findSessionProfile(new Headers({ cookie, 'x-rotininha-device': token }));
    if (!profile) throw new Error('sessão da criança não encontrada');
    expect(toProfileMeResponse(profile)).toEqual({
      user: { id: lia.id, name: 'Lia', email: null },
      family: { id: lia.familyId, name: 'Família Silva', role: 'crianca' },
    });
    // Sem o aparelho, a mesma sessão não vale; e nunca vira pessoa do web.
    expect(await server.accounts.findSessionActor(new Headers({ cookie }))).toBeNull();
    expect(await server.accounts.findSessionPerson(new Headers({ cookie, 'x-rotininha-device': token }))).toBeNull();
  });

  it('aparelho não vinculado, ou desvinculado, não entra nem com o padrão certo', async () => {
    const { server, ana, lia, token } = await setup();
    const none = await signInWithPattern(server, null, lia.id, liaPattern);
    expect(none.status).toBe(403);
    expect(await none.json()).toMatchObject({ code: 'device.not-linked' });

    await server.access.unlinkDevice(ana, token);
    const revoked = await signInWithPattern(server, token, lia.id, liaPattern);
    expect(revoked.status).toBe(403);
    expect(sessionCookie(revoked)).not.toContain('session_token');
  });

  it('o banco guarda só hashes: nem o padrão nem o token do aparelho', async () => {
    const { lia, token } = await setup();
    const [credential] = await db.select().from(childCredentials).where(eq(childCredentials.childId, lia.id));
    expect(credential?.patternHash).toBeTruthy();
    expect(credential?.patternHash).not.toContain(liaPattern.join('-'));
    const devices = await db.select().from(linkedDevices);
    expect(devices.map((device) => device.tokenHash)).not.toContain(token);
    expect(devices[0]?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('5 erros pausam por 5 minutos com alerta; depois da pausa, o padrão certo entra', async () => {
    const { server, clock, alerts, lia, token } = await setup();
    for (let i = 0; i < 4; i++) {
      const response = await signInWithPattern(server, token, lia.id, wrong);
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ code: 'pattern.wrong' });
    }
    const fifth = await signInWithPattern(server, token, lia.id, wrong);
    expect(fifth.status).toBe(429);
    expect(await fifth.json()).toMatchObject({ code: 'pattern.locked', lockedUntil: '2027-01-04T12:05:00.000Z' });
    expect(alerts.sent).toEqual([expect.objectContaining({ childId: lia.id, lockedUntil: new Date('2027-01-04T12:05:00.000Z') })]);

    const children = await server.access.deviceChildren(token);
    expect(children.find((child) => child.id === lia.id)?.lockedUntil).toEqual(new Date('2027-01-04T12:05:00.000Z'));

    clock.advance(4 * 60 * 1000);
    expect((await signInWithPattern(server, token, lia.id, liaPattern)).status).toBe(429);
    clock.advance(60 * 1000);
    expect((await signInWithPattern(server, token, lia.id, liaPattern)).status).toBe(200);
    expect(alerts.sent).toHaveLength(1);
  });

  it('rajada simultânea: 19 erros e 1 acerto verificam no máximo 5 desenhos, e o certo é recusado na pausa', async () => {
    const { server, alerts, verifications, lia, token } = await setup();

    const responses = await Promise.all([
      ...Array.from({ length: 19 }, () => signInWithPattern(server, token, lia.id, wrong)),
      signInWithPattern(server, token, lia.id, liaPattern),
    ]);
    const statuses = responses.map((response) => response.status);

    expect(verifications.count).toBeLessThanOrEqual(5);
    // Desenho errado verificado responde 401; o resto foi recusado pela pausa (429) sem verificar.
    expect(statuses.filter((status) => status === 401).length).toBeLessThanOrEqual(4);
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(15);
    expect(alerts.sent).toHaveLength(1);
    const [credential] = await db.select().from(childCredentials).where(eq(childCredentials.childId, lia.id));
    expect(credential?.lockedUntil).toEqual(new Date('2027-01-04T12:05:00.000Z'));

    // Durante a pausa, o desenho certo não entra e não chega a ser verificado.
    const before = verifications.count;
    const during = await signInWithPattern(server, token, lia.id, liaPattern);
    expect(during.status).toBe(429);
    expect(verifications.count).toBe(before);
  });

  it('o Responsável destrava na hora', async () => {
    const { server, ana, lia, token } = await setup();
    for (let i = 0; i < 5; i++) await signInWithPattern(server, token, lia.id, wrong);
    await server.access.unlock(ana, lia.id);
    expect((await signInWithPattern(server, token, lia.id, liaPattern)).status).toBe(200);
  });

  it('CA-002-08: aparelho de uma Família não entra como Criança de outra', async () => {
    const { server, davi, token } = await setup();
    const response = await signInWithPattern(server, token, davi.id, liaPattern);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: 'child.not-in-family' });
    expect((await server.access.deviceChildren(token)).map((child) => child.nickname)).toEqual(['Lia']);
  });

  it('CA-002-09: excluir a Criança apaga o usuário dela, as sessões e a credencial', async () => {
    const { server, ana, lia, token } = await setup();
    const cookie = sessionCookie(await signInWithPattern(server, token, lia.id, liaPattern));
    expect(await db.select().from(sessions).where(eq(sessions.userId, lia.id))).toHaveLength(1);

    await server.children.delete(ana, lia.id, 'Lia');

    expect(await db.select().from(users).where(eq(users.id, lia.id))).toEqual([]);
    expect(await db.select().from(sessions).where(eq(sessions.userId, lia.id))).toEqual([]);
    expect(await db.select().from(childCredentials).where(eq(childCredentials.childId, lia.id))).toEqual([]);
    expect(await server.accounts.findSessionProfile(new Headers({ cookie, 'x-rotininha-device': token }))).toBeNull();
  });
});

describe('"Entrar sem desenho"', () => {
  async function guardianCookie(server: Server): Promise<string> {
    const response = await callAuth(server, '/sign-in/email', { email: 'ana@teste.rotininha', password: 'senha-da-ana' });
    expect(response.status).toBe(200);
    return sessionCookie(response);
  }

  it('o Responsável escolhe a Criança, e o aparelho fica só com a sessão dela', async () => {
    const { server, ana, lia, token } = await setup();
    await server.access.setSignInWithoutPattern(ana, lia.id, true);
    const cookie = await guardianCookie(server);

    const response = await callAuth(server, '/sign-in/child', { childId: lia.id }, { cookie, 'x-rotininha-device': token });
    expect(response.status).toBe(200);

    const childCookie = sessionCookie(response);
    expect(await server.accounts.findSessionActor(new Headers({ cookie: childCookie, 'x-rotininha-device': token }))).toEqual({
      role: 'crianca',
      id: lia.id,
      familyId: lia.familyId,
    });
    // A sessão do Responsável usada no atalho foi encerrada.
    expect(await server.accounts.findSessionPerson(new Headers({ cookie }))).toBeNull();
  });

  it('sem a preferência ligada, ou sem sessão de Responsável, é recusado', async () => {
    const { server, lia, token } = await setup();
    const cookie = await guardianCookie(server);
    const off = await callAuth(server, '/sign-in/child', { childId: lia.id }, { cookie, 'x-rotininha-device': token });
    expect(off.status).toBe(409);
    expect(await off.json()).toMatchObject({ code: 'pattern.required' });

    const anonymous = await callAuth(server, '/sign-in/child', { childId: lia.id }, { 'x-rotininha-device': token });
    expect(anonymous.status).toBe(401);
  });
});

describe('e-mail sintético da Criança', () => {
  it('ninguém cria conta com ele, e a Criança continua entrando', async () => {
    const { server, lia, token } = await setup();
    const taken = await callAuth(server, '/sign-up/email', { name: 'Intrusa', email: `${lia.id}@crianca.rotininha.invalid`, password: 'senha-qualquer-123' });
    expect(taken.status).toBe(400);
    expect(await taken.json()).toMatchObject({ code: 'RESERVED_EMAIL' });
    await expect(
      server.accounts.signUp({ name: 'Intrusa', email: `outra@CRIANCA.rotininha.invalid`, password: 'senha-qualquer-123' }, new Headers()),
    ).rejects.toMatchObject({ code: 'auth.email-reserved' });

    expect((await signInWithPattern(server, token, lia.id, liaPattern)).status).toBe(200);
  });

  it('não recebe link de troca de senha', async () => {
    const { server, resetLinks, lia, token } = await setup();
    expect((await signInWithPattern(server, token, lia.id, liaPattern)).status).toBe(200);

    const reset = await callAuth(server, '/request-password-reset', { email: `${lia.id}@crianca.rotininha.invalid`, redirectTo: `${BASE_URL}/trocar-senha` });
    expect(reset.status).toBe(400);
    expect(await reset.json()).toMatchObject({ code: 'RESERVED_EMAIL' });
    expect(resetLinks).toHaveLength(0);
  });
});
