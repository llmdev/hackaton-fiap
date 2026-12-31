// Preferências de acessibilidade contra o Postgres real (ADR-0022, ADR-0033): o que o Responsável salva no web
// é o que o app lê em qualquer Aparelho vinculado, e a Criança só troca a paleta e o som.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_PREFERENCES, type Actor } from '@rotininha/core';
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from './composition.ts';
import { myPreferencesResponse, updateMyPreferencesResponse } from './http/preferences.ts';
import { childCredentials, childPreferences } from './infrastructure/db/schema.ts';
import { resetDatabase } from './infrastructure/db/seed.ts';
import { LocalFileStorage } from './infrastructure/storage/local-file-storage.ts';
import { connectTestDatabase, manualClock, queuedCodes, sequentialIds } from './testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const BASE_URL = 'http://localhost:3000';
const liaPattern = [0, 3, 6, 7];

const guardian = (id: string, familyId: string): Actor => ({ role: 'responsavel', id, familyId });

async function setup() {
  const server = createServer(
    db,
    {
      clock: manualClock('2027-01-04T12:00:00.000Z'),
      ids: sequentialIds(),
      codes: queuedCodes('AAA234'),
      files: new LocalFileStorage(join(tmpdir(), 'rotininha-preferences')),
    },
    { baseURL: BASE_URL, secret: 'segredo-dos-testes-de-integracao-0123456789', mailer: { send: async () => undefined } },
  );
  const anaAccount = await server.accounts.signUp({ name: 'Ana', email: 'ana@teste.rotininha', password: 'senha-da-ana' }, new Headers());
  const carlaAccount = await server.accounts.signUp({ name: 'Carla', email: 'carla@teste.rotininha', password: 'senha-da-carla' }, new Headers());
  const silva = await server.family.create({ person: { userId: anaAccount.userId, name: 'Ana' }, name: 'Família Silva' });
  const souza = await server.family.create({ person: { userId: carlaAccount.userId, name: 'Carla' }, name: 'Família Souza' });
  const ana = guardian(anaAccount.userId, silva.id);
  const carla = guardian(carlaAccount.userId, souza.id);
  const lia = await server.children.add(ana, { nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde' });
  await server.access.setPattern(ana, lia.id, liaPattern);
  return { server, ana, carla, lia };
}

type Server = Awaited<ReturnType<typeof setup>>['server'];

/** Entra como a Criança num aparelho vinculado, como o app faz, e devolve os cabeçalhos de cada pedido. */
async function childOnNewDevice(server: Server, guardianActor: Actor, childId: string): Promise<Record<string, string>> {
  const { token } = await server.access.linkDevice(guardianActor);
  const response = await server.auth.handler(
    new Request(`${BASE_URL}/api/auth/sign-in/pattern`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'expo-origin': 'rotininha://', 'x-rotininha-device': token },
      body: JSON.stringify({ childId, pattern: liaPattern }),
    }),
  );
  expect(response.status).toBe(200);
  const cookie = response.headers
    .getSetCookie()
    .map((header) => header.split(';')[0])
    .join('; ');
  return { cookie, 'x-rotininha-device': token };
}

const api = (headers: Record<string, string>, init: RequestInit = {}) =>
  new Request(`${BASE_URL}/api/eu/preferencias`, { ...init, headers: { ...headers, 'content-type': 'application/json' } });

beforeEach(async () => {
  await resetDatabase(db);
});

afterAll(async () => {
  await connection.close();
});

describe('preferências de acessibilidade no Postgres', () => {
  it('CA-002-11: as preferências salvas pelo Responsável valem nos dois aparelhos em que a Criança entra', async () => {
    const { server, ana, lia } = await setup();
    await server.preferences.update(ana, lia.id, { fontSize: 3, palette: 'mar', colorMode: 'dark', dyslexiaFont: true });

    const first = await childOnNewDevice(server, ana, lia.id);
    const second = await childOnNewDevice(server, ana, lia.id);
    const expected = { childId: lia.id, preferences: { ...DEFAULT_PREFERENCES, fontSize: 3, palette: 'mar', colorMode: 'dark', dyslexiaFont: true } };

    for (const headers of [first, second]) {
      const response = await myPreferencesResponse(server, api(headers));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(expected);
    }
  });

  it('CA-002-12: pela API, a Criança não muda a fonte, mas muda a paleta e o som', async () => {
    const { server, ana, lia } = await setup();
    const headers = await childOnNewDevice(server, ana, lia.id);

    const refused = await updateMyPreferencesResponse(server, api(headers, { method: 'PATCH', body: JSON.stringify({ fontSize: 4 }) }));
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ code: 'access.child-preference-not-allowed' });
    expect(await db.select().from(childPreferences)).toHaveLength(0);

    const saved = await updateMyPreferencesResponse(server, api(headers, { method: 'PATCH', body: JSON.stringify({ palette: 'bosque', sound: false }) }));
    expect(saved.status).toBe(200);
    const [row] = await db.select().from(childPreferences).where(eq(childPreferences.childId, lia.id));
    expect(row).toMatchObject({ familyId: lia.familyId, palette: 'bosque', sound: false, fontSize: 1 });
    expect((await server.preferences.get(ana, lia.id)).preferences).toMatchObject({ palette: 'bosque', sound: false });
  });

  it('"Entrar sem desenho" fica só na credencial da Criança, e ela nunca vê nem muda', async () => {
    const { server, ana, lia } = await setup();
    const saved = await server.preferences.update(ana, lia.id, { signInWithoutPattern: true, simpleMode: true });
    expect(saved.signInWithoutPattern).toBe(true);
    const [credential] = await db.select().from(childCredentials).where(eq(childCredentials.childId, lia.id));
    expect(credential?.signInWithoutPattern).toBe(true);

    const headers = await childOnNewDevice(server, ana, lia.id);
    const mine = await (await myPreferencesResponse(server, api(headers))).json();
    expect(mine).not.toHaveProperty('signInWithoutPattern');
    const refused = await updateMyPreferencesResponse(server, api(headers, { method: 'PATCH', body: JSON.stringify({ signInWithoutPattern: false }) }));
    expect(refused.status).toBe(403);
  });

  it('CA-002-08: o Responsável de outra Família não lê nem muda', async () => {
    const { server, carla, lia } = await setup();
    await expect(server.preferences.get(carla, lia.id)).rejects.toMatchObject({ code: 'child.not-in-family' });
    await expect(server.preferences.update(carla, lia.id, { fontSize: 2 })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });

  it('CA-002-09: excluir a Criança apaga as preferências dela', async () => {
    const { server, ana, lia } = await setup();
    await server.preferences.update(ana, lia.id, { fontSize: 2 });
    expect(await db.select().from(childPreferences)).toHaveLength(1);

    await server.children.delete(ana, lia.id, 'Lia');

    expect(await db.select().from(childPreferences)).toHaveLength(0);
  });
});
