import { accessScenario } from '../../../adapters/in-memory/access-scenario.ts';
import { findLinkedDevice, linkDeviceUseCase, unlinkDeviceUseCase } from './link-device.ts';

describe('vincular aparelho', () => {
  it('o Responsável vincula o aparelho à própria Família e recebe o token uma vez', async () => {
    const { deps, devices, ana } = await accessScenario();
    const { device, token } = await linkDeviceUseCase(deps, ana);

    expect(device).toMatchObject({ familyId: 'silva', linkedBy: 'ana', revokedAt: null });
    expect(token).toBe('token-1');
    expect(await findLinkedDevice(deps, token)).toEqual(device);
    // O servidor guarda só o hash do token.
    expect(devices.storedTokenHashes()).not.toContain(token);
  });

  it('CA-002-07: a Criança não vincula aparelho', async () => {
    const { deps, kid } = await accessScenario();
    await expect(linkDeviceUseCase(deps, kid)).rejects.toMatchObject({ code: 'access.child-not-allowed' });
  });

  it('desvincular encerra o vínculo: o token deixa de valer', async () => {
    const { deps, ana } = await accessScenario();
    const { token } = await linkDeviceUseCase(deps, ana);
    await unlinkDeviceUseCase(deps, ana, token);
    await expect(findLinkedDevice(deps, token)).rejects.toMatchObject({ code: 'device.not-linked' });
  });

  it('CA-002-08: Responsável de outra Família não desvincula o aparelho', async () => {
    const { deps, ana, carla } = await accessScenario();
    const { token } = await linkDeviceUseCase(deps, ana);
    await expect(unlinkDeviceUseCase(deps, carla, token)).rejects.toMatchObject({ code: 'access.other-family' });
    await expect(findLinkedDevice(deps, token)).resolves.toBeTruthy();
  });

  it('token desconhecido ou vazio é aparelho não vinculado', async () => {
    const { deps, ana } = await accessScenario();
    await expect(findLinkedDevice(deps, 'inventado')).rejects.toMatchObject({ code: 'device.not-linked' });
    await expect(findLinkedDevice(deps, '')).rejects.toMatchObject({ code: 'device.not-linked' });
    await expect(unlinkDeviceUseCase(deps, ana, 'inventado')).rejects.toMatchObject({ code: 'device.not-linked' });
  });
});
