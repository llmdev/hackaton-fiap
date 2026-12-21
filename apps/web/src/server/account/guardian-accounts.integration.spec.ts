// Conta do Responsável contra o Postgres real: Better Auth + casos de uso de Família (ADR-0017, #14).
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from '../composition.ts';
import type { PasswordResetMailer } from '../infrastructure/auth/password-reset-mailer.ts';
import { DrizzleInviteRepository } from '../infrastructure/family/drizzle-invite-repository.ts';
import { resetDatabase, SEED_GUARDIANS, SEED_OPEN_INVITE, SEED_PASSWORD, seedDatabase } from '../infrastructure/db/seed.ts';
import { toMeResponse } from '../http/me.ts';
import { connectTestDatabase } from '../testing/test-database.ts';

const connection = connectTestDatabase();
const { db } = connection;
const BASE_URL = 'http://localhost:3000';

const sentLinks: string[] = [];
const mailer: PasswordResetMailer = { send: async ({ url }) => void sentLinks.push(url) };
const server = createServer(db, {}, { baseURL: BASE_URL, secret: 'segredo-dos-testes-de-integracao-0123456789', mailer });
const { accounts } = server;

const noHeaders = () => new Headers();

/** Entra pelo endpoint HTTP do Better Auth, como o navegador, e devolve os headers com o cookie de sessão. */
async function signInOverHttp(email: string, password: string): Promise<Headers> {
  const response = await server.auth.handler(
    new Request(`${BASE_URL}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: BASE_URL },
      body: JSON.stringify({ email, password }),
    }),
  );
  expect(response.status).toBe(200);
  const cookie = response.headers
    .getSetCookie()
    .map((header) => header.split(';')[0])
    .join('; ');
  expect(cookie).toContain('session_token');
  return new Headers({ cookie });
}

const ana = { name: 'Ana', email: 'ana@teste.rotininha', password: 'senha-da-ana' };
const bruno = { name: 'Bruno', email: 'bruno@teste.rotininha', password: 'senha-do-bruno' };

beforeEach(async () => {
  await resetDatabase(db);
  sentLinks.length = 0;
});

afterAll(async () => {
  await connection.close();
});

describe('criar conta e Família', () => {
  it('conta sem Convite entra sem Família e vira Responsável ao criar uma', async () => {
    const result = await accounts.signUp(ana, noHeaders());
    expect(result.joinedFamily).toBe(false);

    const headers = await signInOverHttp(ana.email, ana.password);
    const before = await accounts.findSessionPerson(headers);
    expect(before).toMatchObject({ user: { id: result.userId, name: 'Ana', email: ana.email }, membership: null });

    const family = await server.family.create({ person: { userId: result.userId, name: 'Ana' }, name: 'Família Silva' });
    const after = await accounts.findSessionPerson(headers);
    expect(after?.membership?.actor).toEqual({ role: 'responsavel', id: result.userId, familyId: family.id });
    if (!after) throw new Error('sessão sumiu');
    expect(toMeResponse(after)).toEqual({
      user: { id: result.userId, name: 'Ana', email: ana.email },
      family: { id: family.id, name: 'Família Silva', role: 'responsavel' },
    });
  });

  it('conta com Convite entra na Família de quem convidou e usa o Convite', async () => {
    const { userId: anaId } = await accounts.signUp(ana, noHeaders());
    const family = await server.family.create({ person: { userId: anaId, name: 'Ana' }, name: 'Família Silva' });
    const invite = await server.family.createInvite({ role: 'responsavel', id: anaId, familyId: family.id });

    const result = await accounts.signUp({ ...bruno, inviteCode: invite.code.toLowerCase() }, noHeaders());
    expect(result.joinedFamily).toBe(true);

    const person = await accounts.findSessionPerson(await signInOverHttp(bruno.email, bruno.password));
    expect(person?.membership?.actor).toEqual({ role: 'responsavel', id: result.userId, familyId: family.id });
    expect((await new DrizzleInviteRepository(db).findByCode(invite.code))?.usedBy).toBe(result.userId);
  });

  it('Convite inválido recusa o cadastro antes de criar a conta', async () => {
    await expect(accounts.signUp({ ...bruno, inviteCode: 'ZZZ999' }, noHeaders())).rejects.toMatchObject({ code: 'invite.not-found' });
    await expect(accounts.signIn({ email: bruno.email, password: bruno.password }, noHeaders())).rejects.toMatchObject({
      code: 'auth.invalid-credentials',
    });
  });

  it('e-mail repetido é recusado com mensagem para a pessoa', async () => {
    await accounts.signUp(ana, noHeaders());
    await expect(accounts.signUp({ ...ana, name: 'Outra Ana' }, noHeaders())).rejects.toMatchObject({ code: 'auth.email-taken' });
  });
});

describe('entrar e sair', () => {
  it('senha errada é recusada; a certa abre sessão; sair encerra', async () => {
    await accounts.signUp(ana, noHeaders());
    await expect(accounts.signIn({ email: ana.email, password: 'errada!!' }, noHeaders())).rejects.toMatchObject({
      code: 'auth.invalid-credentials',
    });
    const headers = await signInOverHttp(ana.email, ana.password);
    expect(await accounts.findSessionPerson(headers)).not.toBeNull();
    await accounts.signOut(headers);
    expect(await accounts.findSessionPerson(headers)).toBeNull();
  });

  it('sem cookie não há pessoa', async () => {
    expect(await accounts.findSessionPerson(noHeaders())).toBeNull();
  });

  it('as contas do seed entram com a senha de demonstração', async () => {
    const { silvaFamilyId } = await seedDatabase(db);
    const person = await accounts.findSessionPerson(await signInOverHttp(SEED_GUARDIANS.ana.email, SEED_PASSWORD));
    expect(person?.membership?.actor).toEqual({ role: 'responsavel', id: SEED_GUARDIANS.ana.userId, familyId: silvaFamilyId });
    expect((await server.family.previewInvite(SEED_OPEN_INVITE)).familyName).toBe('Família Silva');
  });
});

describe('recuperar a senha', () => {
  it('manda o link, troca a senha e o link não vale de novo', async () => {
    await accounts.signUp(ana, noHeaders());
    await accounts.requestPasswordReset({ email: ana.email }, `${BASE_URL}/trocar-senha`);
    expect(sentLinks).toHaveLength(1);
    const token = new URL(sentLinks[0] ?? '').pathname.split('/').pop() ?? '';

    await accounts.resetPassword({ token, password: 'senha-nova-da-ana' });
    await signInOverHttp(ana.email, 'senha-nova-da-ana');
    await expect(accounts.signIn({ email: ana.email, password: ana.password }, noHeaders())).rejects.toMatchObject({
      code: 'auth.invalid-credentials',
    });
    await expect(accounts.resetPassword({ token, password: 'outra-senha-123' })).rejects.toMatchObject({ code: 'auth.invalid-token' });
  });

  it('e-mail sem conta responde igual e não manda nada', async () => {
    await accounts.requestPasswordReset({ email: 'ninguem@teste.rotininha' }, `${BASE_URL}/trocar-senha`);
    expect(sentLinks).toHaveLength(0);
  });
});
