import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertDeviceLinked, linkDevice, revokeDevice, type LinkedDevice } from '../../../domain/access/entities/linked-device.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import type { AccessDeps } from './access-deps.ts';

export interface LinkedDeviceWithToken {
  readonly device: LinkedDevice;
  /** Token secreto, devolvido só agora: o aparelho guarda, o servidor fica só com o hash. */
  readonly token: string;
}

/** Um Responsável vincula o aparelho em que está logado à própria Família (ADR-0017, regra 4). */
export async function linkDeviceUseCase(
  deps: Pick<AccessDeps, 'devices' | 'deviceTokens' | 'clock' | 'ids'>,
  actor: Actor,
): Promise<LinkedDeviceWithToken> {
  assertGuardianOfFamily(actor, actor.familyId);
  const device = linkDevice({ id: deps.ids.next(), familyId: actor.familyId, linkedBy: actor.id, now: deps.clock.now() });
  const token = deps.deviceTokens.generate();
  await deps.devices.save(device, token);
  return { device, token };
}

/** Desvincula: dali em diante nenhuma Criança entra por esse aparelho. Só Responsável da mesma Família. */
export async function unlinkDeviceUseCase(
  deps: Pick<AccessDeps, 'devices' | 'clock'>,
  actor: Actor,
  token: string,
): Promise<void> {
  const device = await findLinkedDevice(deps, token);
  assertGuardianOfFamily(actor, device.familyId);
  await deps.devices.save(revokeDevice(device, deps.clock.now()));
}

/** Aparelho vinculado dono do token, ou `device.not-linked`. */
export async function findLinkedDevice(deps: Pick<AccessDeps, 'devices'>, token: string): Promise<LinkedDevice> {
  const device = token ? await deps.devices.findByToken(token) : null;
  assertDeviceLinked(device);
  return device;
}
