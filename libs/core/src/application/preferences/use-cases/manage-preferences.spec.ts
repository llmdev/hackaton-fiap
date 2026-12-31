import { accessScenario } from '../../../adapters/in-memory/access-scenario.ts';
import { InMemoryPreferencesRepository } from '../../../adapters/in-memory/in-memory-preferences-repository.ts';
import type { Actor } from '../../../domain/access/entities/actor.ts';
import { DEFAULT_PREFERENCES } from '../../../domain/preferences/entities/accessibility-preferences.ts';
import {
  getChildPreferencesUseCase,
  getMyPreferencesUseCase,
  updateChildPreferencesUseCase,
  updateMyPreferencesUseCase,
  type PreferencesDeps,
} from './manage-preferences.ts';

const lia: Actor = { role: 'crianca', id: 'lia', familyId: 'silva' };

async function scenario() {
  const access = await accessScenario();
  const preferences = new InMemoryPreferencesRepository();
  const deps: PreferencesDeps = { preferences, credentials: access.credentials, children: access.deps.children };
  return { ...access, deps, preferences };
}

describe('Preferências de acessibilidade por Criança', () => {
  it('sem nada salvo, vale o padrão; o Responsável também vê "Entrar sem desenho"', async () => {
    const { deps, ana } = await scenario();
    expect(await getChildPreferencesUseCase(deps, ana, 'lia')).toEqual({ childId: 'lia', preferences: DEFAULT_PREFERENCES, signInWithoutPattern: false });
    expect(await getMyPreferencesUseCase(deps, lia)).toEqual({ childId: 'lia', preferences: DEFAULT_PREFERENCES });
  });

  it('CA-002-11: o que o Responsável salva é o que a Criança lê depois, em qualquer aparelho', async () => {
    const { deps, ana } = await scenario();
    await updateChildPreferencesUseCase(deps, ana, 'lia', { fontSize: 3, palette: 'mar', colorMode: 'dark', reducedMotion: true });

    const mine = await getMyPreferencesUseCase(deps, lia);
    expect(mine.preferences).toEqual({ ...DEFAULT_PREFERENCES, fontSize: 3, palette: 'mar', colorMode: 'dark', reducedMotion: true });
    expect(mine).not.toHaveProperty('signInWithoutPattern');
  });

  it('CA-002-12: a Criança tenta mudar a fonte e é recusada, sem gravar nada', async () => {
    const { deps, preferences } = await scenario();
    await expect(updateMyPreferencesUseCase(deps, lia, { fontSize: 4, palette: 'bosque' })).rejects.toMatchObject({
      code: 'access.child-preference-not-allowed',
    });
    expect(await preferences.find('silva', 'lia')).toBeNull();
  });

  it('CA-002-12: a Criança muda a paleta e o som, e a mudança é salva', async () => {
    const { deps, ana } = await scenario();
    await updateChildPreferencesUseCase(deps, ana, 'lia', { fontSize: 2 });

    const saved = await updateMyPreferencesUseCase(deps, lia, { palette: 'bosque', sound: false });

    expect(saved.preferences).toEqual({ ...DEFAULT_PREFERENCES, fontSize: 2, palette: 'bosque', sound: false });
    expect((await getChildPreferencesUseCase(deps, ana, 'lia')).preferences.palette).toBe('bosque');
  });

  it('CA-002-07: a Criança não liga "Entrar sem desenho"', async () => {
    const { deps, credentials } = await scenario();
    await expect(updateMyPreferencesUseCase(deps, lia, { signInWithoutPattern: true })).rejects.toMatchObject({
      code: 'access.child-preference-not-allowed',
    });
    expect(await credentials.find('silva', 'lia')).toBeNull();
  });

  it('a Criança só lê e muda as próprias preferências', async () => {
    const { deps } = await scenario();
    await expect(getChildPreferencesUseCase(deps, lia, 'theo')).rejects.toMatchObject({ code: 'access.other-child' });
    await expect(updateChildPreferencesUseCase(deps, lia, 'theo', { palette: 'mar' })).rejects.toMatchObject({ code: 'access.other-child' });
  });

  it('a área "Eu" é só da Criança', async () => {
    const { deps, ana } = await scenario();
    await expect(getMyPreferencesUseCase(deps, ana)).rejects.toMatchObject({ code: 'access.child-only' });
    await expect(updateMyPreferencesUseCase(deps, ana, { palette: 'mar' })).rejects.toMatchObject({ code: 'access.child-only' });
  });

  it('CA-002-08: Responsável de outra Família não lê nem muda', async () => {
    const { deps, carla } = await scenario();
    await expect(getChildPreferencesUseCase(deps, carla, 'lia')).rejects.toMatchObject({ code: 'child.not-in-family' });
    await expect(updateChildPreferencesUseCase(deps, carla, 'lia', { fontSize: 2 })).rejects.toMatchObject({ code: 'child.not-in-family' });
  });

  it('"Entrar sem desenho" é delegado à credencial da Criança, sem coluna duplicada', async () => {
    const { deps, ana, credentials, preferences } = await scenario();
    const saved = await updateChildPreferencesUseCase(deps, ana, 'lia', { signInWithoutPattern: true, simpleMode: true });

    expect(saved.signInWithoutPattern).toBe(true);
    expect(await credentials.find('silva', 'lia')).toMatchObject({ signInWithoutPattern: true });
    expect(await preferences.find('silva', 'lia')).toEqual({ ...DEFAULT_PREFERENCES, simpleMode: true });
  });

  it('valor inválido é recusado antes de gravar qualquer coisa, inclusive a credencial', async () => {
    const { deps, ana, credentials, preferences } = await scenario();
    await expect(updateChildPreferencesUseCase(deps, ana, 'lia', { signInWithoutPattern: true, fontSize: 9 })).rejects.toMatchObject({
      code: 'preferences.invalid',
    });
    await expect(updateChildPreferencesUseCase(deps, ana, 'lia', { signInWithoutPattern: 'sim' })).rejects.toMatchObject({
      code: 'preferences.invalid',
    });
    expect(await credentials.find('silva', 'lia')).toBeNull();
    expect(await preferences.find('silva', 'lia')).toBeNull();
  });
});
