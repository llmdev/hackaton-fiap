import { accessScenario } from '../../../adapters/in-memory/access-scenario.ts';
import { linkDeviceUseCase, unlinkDeviceUseCase } from './link-device.ts';
import { setChildPatternUseCase, setSignInWithoutPatternUseCase } from './manage-child-pattern.ts';
import { PatternLockedError, findChildActorUseCase, signInWithPatternUseCase, signInWithoutPatternUseCase } from './sign-in-child.ts';

const liaPattern = [0, 1, 2, 5];
const wrong = [6, 7, 8, 5];

async function linkedFamily() {
  const scenario = await accessScenario();
  const { token } = await linkDeviceUseCase(scenario.deps, scenario.ana);
  await setChildPatternUseCase(scenario.deps, scenario.ana, 'lia', liaPattern);
  return { ...scenario, token };
}

describe('login da Criança pelo Padrão de desenho', () => {
  it('no aparelho vinculado, o padrão certo devolve o Actor da Criança', async () => {
    const { deps, token } = await linkedFamily();
    await expect(signInWithPatternUseCase(deps, { deviceToken: token, childId: 'lia', pattern: liaPattern })).resolves.toEqual({
      role: 'crianca',
      id: 'lia',
      familyId: 'silva',
    });
  });

  it('sem aparelho vinculado, nenhuma Criança entra, nem com o padrão certo', async () => {
    const { deps, ana, token } = await linkedFamily();
    const attempt = (deviceToken: string) => signInWithPatternUseCase(deps, { deviceToken, childId: 'lia', pattern: liaPattern });
    await expect(attempt('inventado')).rejects.toMatchObject({ code: 'device.not-linked' });
    await unlinkDeviceUseCase(deps, ana, token);
    await expect(attempt(token)).rejects.toMatchObject({ code: 'device.not-linked' });
  });

  it('CA-002-08: aparelho de uma Família não entra como Criança de outra', async () => {
    const { deps, carla, token } = await linkedFamily();
    await setChildPatternUseCase(deps, carla, 'davi', liaPattern);
    await expect(signInWithPatternUseCase(deps, { deviceToken: token, childId: 'davi', pattern: liaPattern })).rejects.toMatchObject({
      code: 'child.not-in-family',
    });
  });

  it('padrão errado é recusado e conta um erro; malformado também conta', async () => {
    const { deps, credentials, token } = await linkedFamily();
    await expect(signInWithPatternUseCase(deps, { deviceToken: token, childId: 'lia', pattern: wrong })).rejects.toMatchObject({
      code: 'pattern.wrong',
    });
    await expect(signInWithPatternUseCase(deps, { deviceToken: token, childId: 'lia', pattern: [0, 0] })).rejects.toMatchObject({
      code: 'pattern.wrong',
    });
    expect((await credentials.find('silva', 'lia'))?.failedAttempts).toBe(2);
  });

  it('Criança sem padrão cadastrado recebe orientação, sem contar erro', async () => {
    const { deps, token } = await linkedFamily();
    await expect(signInWithPatternUseCase(deps, { deviceToken: token, childId: 'theo', pattern: liaPattern })).rejects.toMatchObject({
      code: 'pattern.not-set',
    });
  });

  it('5 erros seguidos pausam por 5 minutos, avisam os Responsáveis uma vez e não punem', async () => {
    const { deps, clock, patternLockAlerts, token } = await linkedFamily();
    const attempt = (pattern: number[]) => signInWithPatternUseCase(deps, { deviceToken: token, childId: 'lia', pattern });
    for (let i = 0; i < 4; i++) await expect(attempt(wrong)).rejects.toMatchObject({ code: 'pattern.wrong' });

    const fifth = await attempt(wrong).catch((error: unknown) => error);
    expect(fifth).toBeInstanceOf(PatternLockedError);
    expect((fifth as PatternLockedError).lockedUntil).toEqual(new Date('2027-01-10T12:05:00.000Z'));
    expect(patternLockAlerts.sent).toEqual([
      { familyId: 'silva', childId: 'lia', childNickname: 'Lia', lockedUntil: new Date('2027-01-10T12:05:00.000Z') },
    ]);

    // Pausado, nem o padrão certo entra, e a tentativa não renova a pausa nem gera outro alerta.
    clock.advanceMinutes(4);
    await expect(attempt(liaPattern)).rejects.toMatchObject({ code: 'pattern.locked' });
    expect(patternLockAlerts.sent).toHaveLength(1);

    clock.advanceMinutes(1);
    await expect(attempt(liaPattern)).resolves.toMatchObject({ role: 'crianca', id: 'lia' });
  });

  it('uma rajada simultânea verifica no máximo 5 desenhos e o certo não fura a pausa', async () => {
    const { deps, patternLockAlerts, token } = await linkedFamily();
    let verified = 0;
    const counting = { ...deps, hasher: { ...deps.hasher, verify: async (...args: Parameters<typeof deps.hasher.verify>) => {
      verified += 1;
      return deps.hasher.verify(...args);
    } } };
    const attempt = (pattern: number[]) => signInWithPatternUseCase(counting, { deviceToken: token, childId: 'lia', pattern });

    const results = await Promise.allSettled([...Array.from({ length: 19 }, () => attempt(wrong)), attempt(liaPattern)]);

    expect(verified).toBeLessThanOrEqual(5);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(0);
    expect(patternLockAlerts.sent).toHaveLength(1);
    await expect(attempt(liaPattern)).rejects.toMatchObject({ code: 'pattern.locked' });
  });

  it('acertar zera os erros: a contagem é de erros seguidos', async () => {
    const { deps, credentials, token } = await linkedFamily();
    const attempt = (pattern: number[]) => signInWithPatternUseCase(deps, { deviceToken: token, childId: 'lia', pattern });
    for (let i = 0; i < 4; i++) await attempt(wrong).catch(() => undefined);
    await attempt(liaPattern);
    expect(await credentials.find('silva', 'lia')).toMatchObject({ failedAttempts: 0, lockedUntil: null });
    await expect(attempt(wrong)).rejects.toMatchObject({ code: 'pattern.wrong' });
  });
});

describe('"Entrar sem desenho"', () => {
  it('o Responsável da Família entra como a Criança quando a preferência está ligada', async () => {
    const { deps, ana, token } = await linkedFamily();
    await setSignInWithoutPatternUseCase(deps, ana, 'theo', true);
    await expect(signInWithoutPatternUseCase(deps, ana, { deviceToken: token, childId: 'theo' })).resolves.toEqual({
      role: 'crianca',
      id: 'theo',
      familyId: 'silva',
    });
  });

  it('com a preferência desligada, exige o desenho', async () => {
    const { deps, ana, token } = await linkedFamily();
    await expect(signInWithoutPatternUseCase(deps, ana, { deviceToken: token, childId: 'lia' })).rejects.toMatchObject({
      code: 'pattern.required',
    });
  });

  it('CA-002-07 e CA-002-08: nem a Criança nem Responsável de outra Família usam o atalho', async () => {
    const { deps, ana, carla, kid, token } = await linkedFamily();
    await setSignInWithoutPatternUseCase(deps, ana, 'theo', true);
    await expect(signInWithoutPatternUseCase(deps, kid, { deviceToken: token, childId: 'theo' })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    await expect(signInWithoutPatternUseCase(deps, carla, { deviceToken: token, childId: 'theo' })).rejects.toMatchObject({
      code: 'access.other-family',
    });
  });

  it('exige aparelho vinculado', async () => {
    const { deps, ana } = await linkedFamily();
    await expect(signInWithoutPatternUseCase(deps, ana, { deviceToken: 'inventado', childId: 'theo' })).rejects.toMatchObject({
      code: 'device.not-linked',
    });
  });
});

describe('sessão da Criança como Actor', () => {
  it('vale só com um aparelho vinculado da Família dela', async () => {
    const { deps, ana, carla, token } = await linkedFamily();
    const { token: souzaDevice } = await linkDeviceUseCase(deps, carla);

    expect(await findChildActorUseCase(deps, 'lia', token)).toEqual({ role: 'crianca', id: 'lia', familyId: 'silva' });
    expect(await findChildActorUseCase(deps, 'lia', null)).toBeNull();
    expect(await findChildActorUseCase(deps, 'lia', souzaDevice)).toBeNull();
    expect(await findChildActorUseCase(deps, 'lia', 'inventado')).toBeNull();
    expect(await findChildActorUseCase(deps, 'ana', token)).toBeNull();

    await unlinkDeviceUseCase(deps, ana, token);
    expect(await findChildActorUseCase(deps, 'lia', token)).toBeNull();
  });
});
