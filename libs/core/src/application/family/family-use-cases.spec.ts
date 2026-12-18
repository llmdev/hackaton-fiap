import type { Actor } from '../../domain/access/actor.ts';
import { acceptInviteUseCase } from './accept-invite.ts';
import { createFamilyUseCase } from './create-family.ts';
import { createInviteUseCase } from './create-invite.ts';
import { listFamilyHistoryUseCase } from './list-family-history.ts';
import { removeGuardianUseCase } from './remove-guardian.ts';
import { familyTestDeps } from './testing/in-memory.ts';

const ana = { userId: 'ana', name: 'Ana' };
const bruno = { userId: 'bruno', name: 'Bruno' };
const carla = { userId: 'carla', name: 'Carla' };

const guardianActor = (id: string, familyId: string): Actor => ({ role: 'responsavel', id, familyId });

/** Família da Ana, com um Convite criado por ela. */
async function familyWithInvite() {
  const deps = familyTestDeps();
  const family = await createFamilyUseCase(deps, { person: ana, name: 'Família Silva' });
  const anaActor = guardianActor('ana', family.id);
  const invite = await createInviteUseCase(deps, anaActor);
  return { deps, family, anaActor, invite };
}

describe('criar Família', () => {
  it('CA-002-01: quem cria é o único Responsável, sem nenhuma permissão a mais', async () => {
    const { deps, family, anaActor, invite } = await familyWithInvite();
    expect(family.guardians).toEqual([{ id: 'ana', name: 'Ana', joinedAt: deps.clock.now() }]);

    const joined = await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    const [founder, invited] = joined.guardians;
    expect(Object.keys(founder ?? {}).sort()).toEqual(Object.keys(invited ?? {}).sort());

    // O convidado faz o mesmo que a criadora: inclusive removê-la.
    const withoutAna = await removeGuardianUseCase(deps, guardianActor('bruno', family.id), 'ana');
    expect(withoutAna.guardians.map((guardian) => guardian.id)).toEqual(['bruno']);
    await expect(createInviteUseCase(deps, anaActor)).rejects.toMatchObject({ code: 'family.guardian-not-found' });
  });

  it('recusa quem já é Responsável de uma Família', async () => {
    const { deps } = await familyWithInvite();
    await expect(createFamilyUseCase(deps, { person: ana, name: 'Outra' })).rejects.toMatchObject({
      code: 'family.already-member',
    });
  });

  it('registra a criação no histórico', async () => {
    const { deps, anaActor } = await familyWithInvite();
    const [created] = await listFamilyHistoryUseCase(deps, anaActor);
    expect(created).toMatchObject({ action: 'family.created', actor: { id: 'ana', name: 'Ana' } });
  });
});

describe('Convite', () => {
  it('CA-002-02: recusa o segundo uso do mesmo Convite', async () => {
    const { deps, invite } = await familyWithInvite();
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    await expect(acceptInviteUseCase(deps, { person: carla, code: invite.code })).rejects.toMatchObject({
      code: 'invite.already-used',
    });
  });

  it('CA-002-03: recusa Convite criado há 8 dias por expiração', async () => {
    const { deps, invite } = await familyWithInvite();
    deps.clock.advanceDays(8);
    await expect(acceptInviteUseCase(deps, { person: bruno, code: invite.code })).rejects.toMatchObject({
      code: 'invite.expired',
    });
    expect((await deps.families.findByGuardianId('bruno'))).toBeNull();
  });

  it('aceita o código digitado em minúsculas e com espaços', async () => {
    const { deps, invite } = await familyWithInvite();
    const family = await acceptInviteUseCase(deps, { person: bruno, code: ` ${invite.code.toLowerCase()} ` });
    expect(family.guardians.map((guardian) => guardian.id)).toEqual(['ana', 'bruno']);
  });

  it('recusa código inexistente ou mal formado', async () => {
    const { deps } = await familyWithInvite();
    await expect(acceptInviteUseCase(deps, { person: bruno, code: 'ZZZ999' })).rejects.toMatchObject({
      code: 'invite.not-found',
    });
    await expect(acceptInviteUseCase(deps, { person: bruno, code: '12' })).rejects.toMatchObject({
      code: 'invite.not-found',
    });
  });

  it('recusa quem já tem Família', async () => {
    const { deps, invite } = await familyWithInvite();
    await createFamilyUseCase(deps, { person: bruno, name: 'Família do Bruno' });
    await expect(acceptInviteUseCase(deps, { person: bruno, code: invite.code })).rejects.toMatchObject({
      code: 'family.already-member',
    });
  });

  it('só Responsável da própria Família cria Convite', async () => {
    const { deps, family } = await familyWithInvite();
    await expect(createInviteUseCase(deps, { role: 'crianca', id: 'kid', familyId: family.id })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    await expect(createInviteUseCase(deps, guardianActor('ana', 'outra-familia'))).rejects.toMatchObject({
      code: 'family.not-found',
    });
  });
});

describe('remover Responsável', () => {
  it('CA-002-05: o único Responsável não consegue se remover', async () => {
    const { deps, anaActor } = await familyWithInvite();
    await expect(removeGuardianUseCase(deps, anaActor, 'ana')).rejects.toMatchObject({ code: 'family.last-guardian' });
  });

  it('recusa sessão de Criança', async () => {
    const { deps, family } = await familyWithInvite();
    await expect(
      removeGuardianUseCase(deps, { role: 'crianca', id: 'kid', familyId: family.id }, 'ana'),
    ).rejects.toMatchObject({ code: 'access.child-not-allowed' });
  });
});

describe('histórico da Família', () => {
  it('CA-002-04: quem entrou por Convite vê as ações anteriores à entrada', async () => {
    const { deps, family, invite } = await familyWithInvite();
    deps.clock.advanceDays(1);
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });

    const history = await listFamilyHistoryUseCase(deps, guardianActor('bruno', family.id));
    expect(history.map((entry) => entry.action)).toEqual(['family.created', 'invite.created', 'guardian.joined']);
  });

  it('CA-002-06: ações de Responsável removido mantêm o nome dele', async () => {
    const { deps, family, invite } = await familyWithInvite();
    await acceptInviteUseCase(deps, { person: bruno, code: invite.code });
    deps.clock.advanceDays(1);
    await removeGuardianUseCase(deps, guardianActor('bruno', family.id), 'ana');

    const history = await listFamilyHistoryUseCase(deps, guardianActor('bruno', family.id));
    const byAna = history.filter((entry) => entry.actor.id === 'ana');
    expect(byAna.map((entry) => entry.action)).toEqual(['family.created', 'invite.created']);
    expect(byAna.every((entry) => entry.actor.name === 'Ana')).toBe(true);
    expect(history.at(-1)).toMatchObject({
      action: 'guardian.removed',
      actor: { id: 'bruno', name: 'Bruno' },
      subject: { id: 'ana', name: 'Ana' },
    });
  });

  it('recusa Criança e outra Família', async () => {
    const { deps, family } = await familyWithInvite();
    await expect(listFamilyHistoryUseCase(deps, { role: 'crianca', id: 'kid', familyId: family.id })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    // Actor de outra Família só vê o histórico da própria (vazio aqui): o filtro é pelo familyId do Actor.
    expect(await listFamilyHistoryUseCase(deps, guardianActor('zeca', 'outra-familia'))).toEqual([]);
  });
});
