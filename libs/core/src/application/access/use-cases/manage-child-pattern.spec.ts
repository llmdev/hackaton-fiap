import { accessScenario } from '../../../adapters/in-memory/access-scenario.ts';
import { linkDeviceUseCase } from './link-device.ts';
import { listDeviceChildrenUseCase } from './list-device-children.ts';
import type { ChildCredential } from '../../../domain/access/entities/child-credential.ts';
import { setChildPatternUseCase, setSignInWithoutPatternUseCase, unlockChildPatternUseCase } from './manage-child-pattern.ts';

function present(credential: ChildCredential | null): ChildCredential {
  if (!credential) throw new Error('credencial não gravada');
  return credential;
}

describe('Padrão de desenho e "Entrar sem desenho" da Criança', () => {
  it('o Responsável cadastra o padrão; só o hash fica guardado', async () => {
    const { deps, credentials, ana } = await accessScenario();
    await setChildPatternUseCase(deps, ana, 'lia', [0, 1, 2, 5]);

    const saved = await credentials.find('silva', 'lia');
    expect(saved).toMatchObject({ childId: 'lia', familyId: 'silva', failedAttempts: 0, lockedUntil: null, signInWithoutPattern: false });
    expect(saved?.patternHash).toBeTruthy();
    expect(saved?.patternHash).not.toContain('0-1-2-5');
  });

  it('recusa padrão fora da regra', async () => {
    const { deps, ana } = await accessScenario();
    await expect(setChildPatternUseCase(deps, ana, 'lia', [0, 1, 2])).rejects.toMatchObject({ code: 'pattern.too-short' });
  });

  it('redefinir troca o hash, tira a pausa e mantém "Entrar sem desenho"', async () => {
    const { deps, credentials, ana } = await accessScenario();
    await setChildPatternUseCase(deps, ana, 'lia', [0, 1, 2, 5]);
    await setSignInWithoutPatternUseCase(deps, ana, 'lia', true);
    const before = await credentials.find('silva', 'lia');
    await credentials.save({ ...present(before), failedAttempts: 0, lockedUntil: new Date('2027-01-10T12:05:00.000Z') });

    await setChildPatternUseCase(deps, ana, 'lia', [8, 7, 6, 3]);

    const after = await credentials.find('silva', 'lia');
    expect(after?.patternHash).not.toBe(before?.patternHash);
    expect(after).toMatchObject({ lockedUntil: null, signInWithoutPattern: true });
  });

  it('o Responsável destrava na hora um login pausado', async () => {
    const { deps, credentials, ana } = await accessScenario();
    await setChildPatternUseCase(deps, ana, 'lia', [0, 1, 2, 5]);
    const credential = await credentials.find('silva', 'lia');
    await credentials.save({ ...present(credential), failedAttempts: 3, lockedUntil: new Date('2027-01-10T12:05:00.000Z') });

    await unlockChildPatternUseCase(deps, ana, 'lia');

    expect(await credentials.find('silva', 'lia')).toMatchObject({ failedAttempts: 0, lockedUntil: null });
  });

  it('"Entrar sem desenho" vale mesmo para Criança ainda sem padrão', async () => {
    const { deps, credentials, ana } = await accessScenario();
    await setSignInWithoutPatternUseCase(deps, ana, 'theo', true);
    expect(await credentials.find('silva', 'theo')).toMatchObject({ patternHash: null, signInWithoutPattern: true });
  });

  it('CA-002-07: a Criança não cadastra padrão, não destrava e não muda a preferência', async () => {
    const { deps, kid } = await accessScenario();
    const refused = { code: 'access.child-not-allowed' };
    await expect(setChildPatternUseCase(deps, kid, 'lia', [0, 1, 2, 5])).rejects.toMatchObject(refused);
    await expect(unlockChildPatternUseCase(deps, kid, 'lia')).rejects.toMatchObject(refused);
    await expect(setSignInWithoutPatternUseCase(deps, kid, 'lia', true)).rejects.toMatchObject(refused);
  });

  it('CA-002-08: Responsável de outra Família não mexe no acesso da Criança', async () => {
    const { deps, credentials, carla } = await accessScenario();
    const refused = { code: 'child.not-in-family' };
    await expect(setChildPatternUseCase(deps, carla, 'lia', [0, 1, 2, 5])).rejects.toMatchObject(refused);
    await expect(unlockChildPatternUseCase(deps, carla, 'lia')).rejects.toMatchObject(refused);
    await expect(setSignInWithoutPatternUseCase(deps, carla, 'lia', true)).rejects.toMatchObject(refused);
    expect(await credentials.find('silva', 'lia')).toBeNull();
  });
});

describe('Crianças do aparelho vinculado', () => {
  it('lista as Crianças da Família do aparelho, com o jeito de entrar de cada uma', async () => {
    const { deps, clock, credentials, ana } = await accessScenario();
    const { token } = await linkDeviceUseCase(deps, ana);
    await setChildPatternUseCase(deps, ana, 'lia', [0, 1, 2, 5]);
    await setSignInWithoutPatternUseCase(deps, ana, 'theo', true);
    const lia = await credentials.find('silva', 'lia');
    const lockedUntil = new Date('2027-01-10T12:05:00.000Z');
    await credentials.save({ ...present(lia), lockedUntil });

    expect(await listDeviceChildrenUseCase(deps, token)).toEqual([
      { id: 'lia', nickname: 'Lia', avatarTone: 'tarde', hasPhoto: false, hasPattern: true, lockedUntil, signInWithoutPattern: false },
      { id: 'theo', nickname: 'Theo', avatarTone: 'tarde', hasPhoto: false, hasPattern: false, lockedUntil: null, signInWithoutPattern: true },
    ]);

    clock.advanceMinutes(5);
    expect((await listDeviceChildrenUseCase(deps, token))[0]?.lockedUntil).toBeNull();
  });

  it('aparelho não vinculado não vê ninguém', async () => {
    const { deps } = await accessScenario();
    await expect(listDeviceChildrenUseCase(deps, 'inventado')).rejects.toMatchObject({ code: 'device.not-linked' });
  });
});
